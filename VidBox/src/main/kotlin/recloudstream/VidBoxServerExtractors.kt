package recloudstream

import com.lagradost.cloudstream3.SubtitleFile
import com.lagradost.cloudstream3.app
import com.lagradost.cloudstream3.network.CloudflareKiller
import com.lagradost.cloudstream3.utils.loadExtractor
import com.lagradost.cloudstream3.utils.ExtractorLinkType
import com.lagradost.cloudstream3.utils.Qualities
import com.lagradost.cloudstream3.utils.newExtractorLink
import com.lagradost.nicehttp.RequestBodyTypes
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.RequestBody.Companion.toRequestBody
import org.jsoup.Jsoup
import org.json.JSONObject
import java.net.URI
import java.net.URLEncoder
import java.util.Locale

/**
 * Resolves VidBox's configured player servers into CloudStream media links.
 * Native CloudStream extractors are tried first; this helper handles common API
 * players and recursively inspects iframe pages for direct HLS/MP4/DASH files.
 */
internal object VidBoxServerExtractors {
    private const val decryptApi = "https://enc-dec.app/api"
    private const val userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
    private const val vixSrcBase = "https://vixsrc.to"
    private val vixSrcCloudflare by lazy { CloudflareKiller() }

    suspend fun extract(
        serverName: String,
        serverUrl: String,
        mediaType: String,
        id: String,
        season: String,
        episode: String,
        requestHeaders: Map<String, String>,
        subtitleCallback: (SubtitleFile) -> Unit,
        callback: (com.lagradost.cloudstream3.utils.ExtractorLink) -> Unit
    ): Boolean {
        val host = runCatching { URI(serverUrl).host.orEmpty().lowercase(Locale.ROOT) }.getOrDefault("")
        val apiResult = when {
            host.contains("vixsrc.to") || serverName.equals("Vidpro", true) ->
                runCatching { extractVixSrc(mediaType, id, season, episode, subtitleCallback, callback) }.getOrDefault(false)
            host.contains("vidlink.pro") || serverName.equals("Echo", true) ->
                runCatching { extractVidLink(mediaType, id, season, episode, subtitleCallback, callback) }.getOrDefault(false)
            host.contains("vidfast") || serverName.equals("Vidfast", true) ->
                runCatching {
                    extractEncryptedPlayer("Vidfast", "https://vidfast.vc", mediaType, id, season, episode,
                        "enc-vidfast", "dec-vidfast", subtitleCallback, callback)
                }.getOrDefault(false)
            host.contains("vidcore") || serverName.equals("Vidcore", true) ->
                runCatching {
                    val origin = "https://" + host.ifBlank { "vidcore.net" }
                    extractEncryptedPlayer("Vidcore", origin, mediaType, id, season, episode,
                        "enc-vidcore", "dec-vidcore", subtitleCallback, callback)
                }.getOrDefault(false)
            else -> false
        }
        if (apiResult) return true
        return runCatching {
            extractGenericPage(serverName, serverUrl, requestHeaders, subtitleCallback, callback, mutableSetOf(), 0)
        }.getOrDefault(false)
    }

    /**
     * VidBox's "Vidpro" option is VixSrc. Its browser player uses blob URLs,
     * so CloudStream must resolve the underlying HLS master playlist itself.
     */
    private suspend fun extractVixSrc(
        mediaType: String,
        id: String,
        season: String,
        episode: String,
        subtitleCallback: (SubtitleFile) -> Unit,
        callback: (com.lagradost.cloudstream3.utils.ExtractorLink) -> Unit
    ): Boolean {
        val pageUrl = if (mediaType == "movie") "$vixSrcBase/movie/$id"
            else "$vixSrcBase/tv/$id/$season/$episode"
        val apiUrl = if (mediaType == "movie") "$vixSrcBase/api/movie/$id"
            else "$vixSrcBase/api/tv/$id/$season/$episode"
        val apiHeaders = mapOf(
            "User-Agent" to userAgent,
            "Accept" to "application/json",
            "Referer" to "$vixSrcBase/",
            "Origin" to vixSrcBase
        )
        val apiPayload = JSONObject(
            app.get(apiUrl, headers = apiHeaders, interceptor = vixSrcCloudflare).text
        )
        val embedPath = apiPayload.optString("src").takeIf { it.isNotBlank() && it != "null" } ?: return false
        val embedUrl = if (embedPath.startsWith("http")) embedPath else URI(vixSrcBase).resolve(embedPath).toString()
        val embedHtml = app.get(
            embedUrl,
            headers = mapOf(
                "User-Agent" to userAgent,
                "Accept" to "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Referer" to pageUrl
            ),
            interceptor = vixSrcCloudflare
        ).text

        val token = Regex("""['"]token['"]\s*:\s*['"]([^'"]+)['"]""")
            .find(embedHtml)?.groupValues?.getOrNull(1) ?: return false
        val expires = Regex("""['"]expires['"]\s*:\s*['"]?([0-9]+)['"]?""")
            .find(embedHtml)?.groupValues?.getOrNull(1) ?: return false
        val asn = Regex("""['"]asn['"]\s*:\s*['"]([^'"]+)['"]""")
            .find(embedHtml)?.groupValues?.getOrNull(1)
        val playlistBase = Regex("""url\s*:\s*['"]([^'"]+)['"]""")
            .find(embedHtml)?.groupValues?.getOrNull(1) ?: return false
        val playlistRoot = if (playlistBase.startsWith("http")) playlistBase
            else URI(embedUrl).resolve(playlistBase).toString()
        val separator = if (playlistRoot.contains("?")) "&" else "?"
        val language = Regex("""[?&]lang=([a-z]{2})""", RegexOption.IGNORE_CASE)
            .find(embedUrl)?.groupValues?.getOrNull(1) ?: "en"
        val playlistUrl = buildString {
            append(playlistRoot).append(separator)
            append("token=").append(URLEncoder.encode(token, "UTF-8"))
            append("&expires=").append(URLEncoder.encode(expires, "UTF-8"))
            append("&h=1&lang=").append(URLEncoder.encode(language, "UTF-8"))
            if (!asn.isNullOrBlank()) append("&asn=").append(URLEncoder.encode(asn, "UTF-8"))
        }
        val playlistHeaders = mapOf(
            "User-Agent" to userAgent,
            "Accept" to "*/*",
            "Referer" to embedUrl,
            "Origin" to vixSrcBase
        )
        val masterPlaylist = app.get(
            playlistUrl, headers = playlistHeaders, interceptor = vixSrcCloudflare
        ).text
        if (!masterPlaylist.trimStart().startsWith("#EXTM3U")) return false

        val bestHeight = Regex("""RESOLUTION=\d+x(\d+)""")
            .findAll(masterPlaylist)
            .mapNotNull { it.groupValues.getOrNull(1)?.toIntOrNull() }
            .maxOrNull() ?: 0
        val quality = when {
            bestHeight >= 2160 -> Qualities.P2160.value
            bestHeight >= 1440 -> Qualities.P1440.value
            bestHeight >= 1080 -> Qualities.P1080.value
            bestHeight >= 720 -> Qualities.P720.value
            bestHeight >= 480 -> Qualities.P480.value
            else -> Qualities.Unknown.value
        }

        val subtitleRows = Regex("""#EXT-X-MEDIA:[^\r\n]*TYPE=SUBTITLES[^\r\n]*""").findAll(masterPlaylist)
        for (row in subtitleRows) {
            val line = row.value
            val uri = Regex("""URI="([^"]+)"""").find(line)?.groupValues?.getOrNull(1) ?: continue
            val label = Regex("""(?:NAME|LANGUAGE)="([^"]+)"""").find(line)?.groupValues?.getOrNull(1) ?: "Unknown"
            val subtitlePlaylistUrl = URI(playlistUrl).resolve(uri).toString()
            val subtitlePlaylist = runCatching {
                app.get(subtitlePlaylistUrl, headers = playlistHeaders, interceptor = vixSrcCloudflare).text
            }.getOrNull() ?: continue
            val vttUrl = subtitlePlaylist.lineSequence().map { it.trim() }
                .firstOrNull { it.startsWith("http") && it.contains(".vtt", true) } ?: continue
            subtitleCallback(SubtitleFile(label, vttUrl))
        }

        callback(newExtractorLink(
            "VidBox",
            "Vidpro - VixSrc" + if (bestHeight > 0) " - " + bestHeight + "p" else "",
            playlistUrl,
            ExtractorLinkType.M3U8
        ) {
            referer = embedUrl
            this.quality = quality
            headers = playlistHeaders
        })
        return true
    }

    private suspend fun extractVidLink(
        mediaType: String,
        id: String,
        season: String,
        episode: String,
        subtitleCallback: (SubtitleFile) -> Unit,
        callback: (com.lagradost.cloudstream3.utils.ExtractorLink) -> Unit
    ): Boolean {
        val encoded = JSONObject(app.get(
            decryptApi + "/enc-vidlink?text=" + URLEncoder.encode(id, "UTF-8"),
            headers = mapOf("User-Agent" to userAgent, "Accept" to "application/json")
        ).text).optString("result")
        if (encoded.isBlank() || encoded == "null") return false

        val apiPath = if (mediaType == "movie") "movie/" + encoded else "tv/" + encoded + "/" + season + "/" + episode
        val apiHeaders = mapOf(
            "User-Agent" to userAgent,
            "Accept" to "application/json",
            "Referer" to "https://filmboom.top/",
            "Origin" to "https://filmboom.top"
        )
        val payload = JSONObject(app.get("https://vidlink.pro/api/b/" + apiPath, headers = apiHeaders).text)
        val stream = payload.optJSONObject("stream") ?: payload
        val qualities = stream.optJSONObject("qualities") ?: return false
        var found = false
        val keys = qualities.keys()
        while (keys.hasNext()) {
            val key = keys.next()
            val item = qualities.optJSONObject(key) ?: continue
            val mediaUrl = item.optString("url").takeIf { it.startsWith("http") } ?: continue
            val kind = item.optString("type").lowercase(Locale.ROOT)
            val linkType = if (kind == "m3u8" || mediaUrl.contains(".m3u8")) ExtractorLinkType.M3U8 else ExtractorLinkType.VIDEO
            val quality = key.toIntOrNull() ?: Qualities.Unknown.value
            callback(newExtractorLink("VidBox", "VidLink - " + key + "p", mediaUrl, linkType) {
                referer = "https://vidlink.pro/"
                this.quality = quality
                headers = apiHeaders
            })
            found = true
        }

        val captions = stream.optJSONArray("captions")
        if (captions != null) {
            for (index in 0 until captions.length()) {
                val caption = captions.optJSONObject(index) ?: continue
                val subtitleUrl = caption.optString("url").takeIf { it.startsWith("http") } ?: continue
                subtitleCallback(SubtitleFile(caption.optString("language").ifBlank { "en" }, subtitleUrl))
            }
        }
        return found
    }

    private suspend fun extractEncryptedPlayer(
        serverName: String,
        baseUrl: String,
        mediaType: String,
        id: String,
        season: String,
        episode: String,
        encEndpoint: String,
        decEndpoint: String,
        subtitleCallback: (SubtitleFile) -> Unit,
        callback: (com.lagradost.cloudstream3.utils.ExtractorLink) -> Unit
    ): Boolean {
        val pageUrl = if (mediaType == "movie") baseUrl + "/movie/" + id + "/" else
            baseUrl + "/tv/" + id + "/" + season + "/" + episode + "/"
        val pageHeaders = mapOf(
            "User-Agent" to userAgent,
            "Accept" to "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Referer" to baseUrl + "/"
        )
        val page = app.get(pageUrl, headers = pageHeaders).text
        val tokenPattern = Regex("""\\*["'](?:en|token)\\*["']\s*:\s*\\*["']([^"']+)""")
        val token = tokenPattern.find(page)?.groupValues?.getOrNull(1) ?: return false

        val init = JSONObject(app.get(
            decryptApi + "/" + encEndpoint + "?text=" + URLEncoder.encode(token, "UTF-8"),
            headers = mapOf("User-Agent" to userAgent, "Accept" to "application/json")
        ).text).optJSONObject("result") ?: return false
        val serversUrl = init.optString("servers")
        val streamBase = init.optString("stream")
        if (!serversUrl.startsWith("http") || !streamBase.startsWith("http")) return false

        val playerHeaders = mutableMapOf(
            "User-Agent" to userAgent,
            "Referer" to baseUrl + "/",
            "Origin" to baseUrl,
            "X-Requested-With" to "XMLHttpRequest"
        )
        init.optString("token").takeIf { it.isNotBlank() && it != "null" }?.let {
            playerHeaders["X-CSRF-Token"] = it
        }

        val encryptedServers = app.post(
            serversUrl,
            requestBody = "".toRequestBody("text/plain".toMediaTypeOrNull()),
            headers = playerHeaders
        ).text
        val servers = postDecrypt(decryptApi + "/" + decEndpoint, encryptedServers)
            .optJSONArray("result") ?: return false
        var found = false

        for (index in 0 until servers.length()) {
            val server = servers.optJSONObject(index) ?: continue
            val dataId = server.optString("data").takeIf { it.isNotBlank() } ?: continue
            val encryptedStream = app.post(
                streamBase.trimEnd('/') + "/" + dataId.trimStart('/'),
                requestBody = "".toRequestBody("text/plain".toMediaTypeOrNull()),
                headers = playerHeaders
            ).text
            val stream = postDecrypt(decryptApi + "/" + decEndpoint, encryptedStream)
                .optJSONObject("result") ?: continue
            val mediaUrl = stream.optString("url").takeIf { it.startsWith("http") } ?: continue
            val linkType = if (mediaUrl.contains(".m3u8")) ExtractorLinkType.M3U8 else ExtractorLinkType.VIDEO

            val tracks = stream.optJSONArray("tracks")
            if (tracks != null) {
                for (trackIndex in 0 until tracks.length()) {
                    val track = tracks.optJSONObject(trackIndex) ?: continue
                    val subtitleUrl = track.optString("file").takeIf { it.startsWith("http") } ?: continue
                    subtitleCallback(SubtitleFile(track.optString("label").ifBlank { "Unknown" }, subtitleUrl))
                }
            }

            val serverLabel = server.optString("name").ifBlank { "Server " + (index + 1) }
            callback(newExtractorLink("VidBox", serverName + " - " + serverLabel, mediaUrl, linkType) {
                referer = baseUrl + "/"
                quality = Qualities.Unknown.value
                headers = playerHeaders
            })
            found = true
        }
        return found
    }

    private suspend fun postDecrypt(endpoint: String, encryptedText: String): JSONObject {
        val body = JSONObject().put("text", encryptedText).toString()
            .toRequestBody(RequestBodyTypes.JSON.toMediaTypeOrNull())
        return JSONObject(app.post(endpoint, requestBody = body, headers = mapOf("User-Agent" to userAgent)).text)
    }

    private suspend fun extractGenericPage(
        serverName: String,
        pageUrl: String,
        inheritedHeaders: Map<String, String>,
        subtitleCallback: (SubtitleFile) -> Unit,
        callback: (com.lagradost.cloudstream3.utils.ExtractorLink) -> Unit,
        visited: MutableSet<String>,
        depth: Int
    ): Boolean {
        if (depth > 2 || visited.size >= 8 || !visited.add(pageUrl)) return false
        val pageHeaders = inheritedHeaders + mapOf(
            "User-Agent" to userAgent,
            "Referer" to pageUrl,
            "Accept" to "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
        )
        val response = runCatching { app.get(pageUrl, headers = pageHeaders) }.getOrNull() ?: return false
        val html = response.text.replace("\\/", "/").replace("&amp;", "&")
        val document = runCatching { Jsoup.parse(html, pageUrl) }.getOrNull() ?: return false
        val candidates = linkedSetOf<String>()

        document.select("video[src],video[data-src],source[src],source[data-src]").forEach { element ->
            val raw = element.attr("src").ifBlank { element.attr("data-src") }
            absoluteUrl(pageUrl, raw)?.let(candidates::add)
        }
        val mediaPattern = Regex("""(?i)(?:https?:)?//[^"'\s<>]+?\.(?:m3u8|mp4|mpd)(?:\?[^"'\s<>]*)?""")
        mediaPattern.findAll(html).forEach { match ->
            absoluteUrl(pageUrl, match.value)?.let(candidates::add)
        }

        var found = false
        for (mediaUrl in candidates) {
            val type = when {
                mediaUrl.substringBefore("?").endsWith(".mpd", true) -> ExtractorLinkType.DASH
                mediaUrl.contains(".m3u8", true) -> ExtractorLinkType.M3U8
                else -> ExtractorLinkType.VIDEO
            }
            val quality = Regex("(2160|1440|1080|720|480|360)").find(mediaUrl)
                ?.groupValues?.getOrNull(1)?.toIntOrNull() ?: Qualities.Unknown.value
            val qualityLabel = if (quality == Qualities.Unknown.value) "Auto" else quality.toString() + "p"
            callback(newExtractorLink("VidBox", serverName + " - " + qualityLabel, mediaUrl, type) {
                referer = pageUrl
                this.quality = quality
                headers = pageHeaders
            })
            found = true
        }

        document.select("track[src],track[data-src]").forEach { track ->
            val raw = track.attr("src").ifBlank { track.attr("data-src") }
            val subtitleUrl = absoluteUrl(pageUrl, raw) ?: return@forEach
            subtitleCallback(SubtitleFile(
                track.attr("label").ifBlank { track.attr("srclang").ifBlank { "Unknown" } },
                subtitleUrl
            ))
        }

        if (depth < 2) {
            document.select("iframe[src],iframe[data-src]").take(8).forEach { frame ->
                val raw = frame.attr("src").ifBlank { frame.attr("data-src") }
                val frameUrl = absoluteUrl(pageUrl, raw) ?: return@forEach
                if (frameUrl == pageUrl || frameUrl.startsWith("javascript:")) return@forEach

                // Let CloudStream's full extractor registry handle nested player hosts first.
                // VidBox embeds often wrap the actual provider in one or two iframe layers.
                var extractorFound = false
                runCatching {
                    loadExtractor(frameUrl, pageUrl, subtitleCallback) { extracted ->
                        callback(extracted)
                        extractorFound = true
                    }
                }
                if (extractorFound) {
                    found = true
                } else if (extractGenericPage(
                    serverName, frameUrl, pageHeaders, subtitleCallback, callback, visited, depth + 1
                )) {
                    found = true
                }
            }
        }
        return found
    }

    private fun absoluteUrl(base: String, value: String): String? {
        val cleaned = value.trim().replace("\\/", "/").replace("&amp;", "&")
        if (cleaned.isBlank() || cleaned.startsWith("data:") || cleaned.startsWith("blob:") || cleaned.startsWith("javascript:")) return null
        val absolute = runCatching { URI(base).resolve(cleaned).toString() }.getOrDefault(cleaned)
        return absolute.takeIf { it.startsWith("http://") || it.startsWith("https://") }
    }
}
