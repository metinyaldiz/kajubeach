package recloudstream

import com.lagradost.cloudstream3.HomePageList
import com.lagradost.cloudstream3.HomePageResponse
import com.lagradost.cloudstream3.LoadResponse
import com.lagradost.cloudstream3.MainAPI
import com.lagradost.cloudstream3.MainPageRequest
import com.lagradost.cloudstream3.SearchResponse
import com.lagradost.cloudstream3.SearchResponseList
import com.lagradost.cloudstream3.SubtitleFile
import com.lagradost.cloudstream3.TvType
import com.lagradost.cloudstream3.app
import com.lagradost.cloudstream3.newEpisode
import com.lagradost.cloudstream3.newHomePageResponse
import com.lagradost.cloudstream3.newTvSeriesLoadResponse
import com.lagradost.cloudstream3.newTvSeriesSearchResponse
import com.lagradost.cloudstream3.newMovieSearchResponse
import com.lagradost.cloudstream3.newMovieLoadResponse
import com.lagradost.cloudstream3.mainPageOf
import com.lagradost.cloudstream3.toNewSearchResponseList
import com.lagradost.cloudstream3.utils.ExtractorLinkType
import com.lagradost.cloudstream3.utils.Qualities
import com.lagradost.cloudstream3.utils.loadExtractor
import com.lagradost.cloudstream3.utils.newExtractorLink
import org.json.JSONObject
import org.jsoup.nodes.Document
import java.net.URLEncoder

class VidBoxProvider : MainAPI() {
    override var mainUrl = "https://vidbox.wtf"
    override var name = "VidBox"
    override var lang = "en"
    override val hasMainPage = true
    override val supportedTypes = setOf(TvType.Movie, TvType.TvSeries)
    override val mainPage = mainPageOf(
        "$mainUrl/search?now_playing=true&type=movie" to "Now Playing Movies",
        "$mainUrl/search?trending=true&type=movie" to "Trending Movies",
        "$mainUrl/search?type=movie" to "Movies",
        "$mainUrl/search?trending=true&type=tv" to "Trending TV Shows",
        "$mainUrl/search?type=tv" to "TV Shows",
        "$mainUrl/search/anime" to "Anime",
        "$mainUrl/asian-drama/latest" to "Asian Drama - Latest",
        "$mainUrl/asian-drama/latest-k-drama" to "Latest K-Drama",
        "$mainUrl/asian-drama/popular" to "Popular Asian Drama",
        "$mainUrl/asian-drama/upcoming" to "Upcoming Asian Drama",
        "$mainUrl/search?type=tv&watch_provider=8" to "Netflix",
        "$mainUrl/search?type=tv&watch_provider=9" to "Amazon Prime",
        "$mainUrl/search?type=tv&watch_provider=350" to "Apple TV+",
        "$mainUrl/search?type=tv&watch_provider=337" to "Disney+",
        "$mainUrl/search?type=tv&watch_provider=386" to "Peacock",
        "$mainUrl/search?type=tv&watch_provider=1899" to "Max",
        "$mainUrl/search?type=movie&with_original_language=hi" to "Indian Movies"
    )

    private val tmdbApiKey = "ef311eb0b9b07b9c73e9fb0a732cc150"
    private val vidriftBase = "https://embed.vidrift.net"
    private val headers = mapOf(
        "User-Agent" to "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
        "Accept-Language" to "en-US,en;q=0.9"
    )
    private val idRegex = Regex("/tv/(\\d+)", RegexOption.IGNORE_CASE)

    override suspend fun getMainPage(page: Int, request: MainPageRequest): HomePageResponse {
        // VidBox search/category URLs are a JavaScript shell ("Loading..." in server HTML).
        // Use TMDB's catalogue API for category data; IDs are TMDB IDs used by VidBox detail/player routes.
        val category = request.name.lowercase()
        val (path, query, type) = when {
            "now playing" in category -> Triple("movie/now_playing", "region=US", TvType.Movie)
            "trending movies" in category -> Triple("trending/movie/week", "", TvType.Movie)
            category == "movies" -> Triple("movie/popular", "", TvType.Movie)
            "trending tv" in category -> Triple("trending/tv/week", "", TvType.TvSeries)
            category == "tv shows" -> Triple("tv/popular", "", TvType.TvSeries)
            "latest k-drama" in category -> Triple("discover/tv", "with_origin_country=KR&sort_by=first_air_date.desc", TvType.TvSeries)
            "popular asian drama" in category -> Triple("discover/tv", "with_origin_country=KR%7CJP%7CCN%7CTH&sort_by=popularity.desc", TvType.TvSeries)
            "upcoming asian drama" in category -> Triple("discover/tv", "with_origin_country=KR%7CJP%7CCN%7CTH&first_air_date.gte=2026-12-07&sort_by=first_air_date.asc", TvType.TvSeries)
            "asian drama" in category -> Triple("discover/tv", "with_origin_country=KR%7CJP%7CCN%7CTH&sort_by=first_air_date.desc", TvType.TvSeries)
            category == "anime" -> Triple("discover/tv", "with_genres=16&with_original_language=ja&sort_by=popularity.desc", TvType.TvSeries)
            "netflix" in category -> Triple("discover/tv", "with_watch_providers=8&watch_region=US&sort_by=popularity.desc", TvType.TvSeries)
            "amazon prime" in category -> Triple("discover/tv", "with_watch_providers=9&watch_region=US&sort_by=popularity.desc", TvType.TvSeries)
            "apple tv" in category -> Triple("discover/tv", "with_watch_providers=350&watch_region=US&sort_by=popularity.desc", TvType.TvSeries)
            "disney" in category -> Triple("discover/tv", "with_watch_providers=337&watch_region=US&sort_by=popularity.desc", TvType.TvSeries)
            "peacock" in category -> Triple("discover/tv", "with_watch_providers=386&watch_region=US&sort_by=popularity.desc", TvType.TvSeries)
            category == "max" || category.contains("max shows") -> Triple("discover/tv", "with_watch_providers=1899&watch_region=US&sort_by=popularity.desc", TvType.TvSeries)
            "indian movies" in category -> Triple("discover/movie", "with_origin_country=IN&sort_by=popularity.desc", TvType.Movie)
            else -> Triple("trending/movie/week", "", TvType.Movie)
        }

        val url = "$tmdbBase/$path?api_key=$tmdbApiKey&language=en-US&page=$page" +
            if (query.isNotBlank()) "&$query" else ""
        val catalogueResponse = app.get(url, headers = headers)
        val catalogueJson = JSONObject(catalogueResponse.text)
        if (catalogueJson.has("success") && !catalogueJson.optBoolean("success", true)) {
            throw IllegalStateException("TMDB catalogue error: " + catalogueJson.optString("status_message"))
        }
        val results = catalogueJson.optJSONArray("results")
            ?: throw IllegalStateException("TMDB catalogue response has no results array")
        val items = buildList<SearchResponse> {
            for (index in 0 until results.length()) {
                val item = results.optJSONObject(index) ?: continue
                val id = item.optInt("id", 0)
                if (id <= 0) continue
                val title = item.optString(if (type == TvType.Movie) "title" else "name")
                    .ifBlank { item.optString("original_name").ifBlank { item.optString("original_title") } }
                if (title.isBlank()) continue
                val posterPath = item.optString("poster_path").takeIf { it.startsWith("/") }
                val detailPath = if (type == TvType.Movie) "movie" else "tv"
                val detailUrl = "$mainUrl/$detailPath/$id"
                val posterUrl = posterPath?.let { "https://image.tmdb.org/t/p/w500$it" }
                val response = if (type == TvType.Movie) {
                    newMovieSearchResponse(title, detailUrl, TvType.Movie) { this.posterUrl = posterUrl }
                } else {
                    newTvSeriesSearchResponse(title, detailUrl, TvType.TvSeries) { this.posterUrl = posterUrl }
                }
                add(response)
            }
        }
        val totalPages = catalogueJson.optInt("total_pages", page)
        return newHomePageResponse(request, items, page < totalPages)
    }

    private val tmdbBase = "https://api.themoviedb.org/3"

    // CloudStream's template and older app code call search(query).
    // Keep that entry point, and expose pagination for newer app builds as well.
    override suspend fun search(query: String): List<SearchResponse>? {
        return searchResults(query, 1)
    }

    override suspend fun search(query: String, page: Int): SearchResponseList? {
        return searchResults(query, page).toNewSearchResponseList()
    }

    private suspend fun searchResults(query: String, page: Int): List<SearchResponse> {
        val cleanedQuery = query.trim()
        if (cleanedQuery.isBlank()) return emptyList()

        val encodedQuery = URLEncoder.encode(cleanedQuery, "UTF-8")
        val movieUrl = "$tmdbBase/search/movie?api_key=$tmdbApiKey&language=en-US&query=$encodedQuery&page=$page&include_adult=false"
        val tvUrl = "$tmdbBase/search/tv?api_key=$tmdbApiKey&language=en-US&query=$encodedQuery&page=$page&include_adult=false"

        return buildList<SearchResponse> {
            val seen = mutableSetOf<String>()

            fun addNativeResults(payload: JSONObject) {
                val items = payload.optJSONArray("data") ?: return
                for (index in 0 until items.length()) {
                    val item = items.optJSONObject(index) ?: continue
                    val mediaType = item.optString("media_type").lowercase()
                    val type = when (mediaType) {
                        "movie" -> TvType.Movie
                        "tv", "series" -> TvType.TvSeries
                        else -> continue
                    }
                    val id = item.optInt("id", 0)
                    if (id <= 0) continue
                    val key = "${mediaType}:$id"
                    if (!seen.add(key)) continue
                    val title = item.optString(if (type == TvType.Movie) "title" else "name")
                        .ifBlank { item.optString("title").ifBlank { item.optString("name") } }
                    if (title.isBlank()) continue
                    val posterPath = item.optString("poster_path").takeIf { it.startsWith("/") }
                        ?: item.optString("poster").takeIf { it.startsWith("/") }
                    val detailUrl = "$mainUrl/${if (type == TvType.Movie) "movie" else "tv"}/$id"
                    val poster = posterPath?.let { "https://image.tmdb.org/t/p/w500$it" }
                    add(if (type == TvType.Movie) {
                        newMovieSearchResponse(title, detailUrl, TvType.Movie) { posterUrl = poster }
                    } else {
                        newTvSeriesSearchResponse(title, detailUrl, TvType.TvSeries) { posterUrl = poster }
                    })
                }
            }

            fun addTmdbResults(payload: JSONObject, type: TvType) {
                val items = payload.optJSONArray("results") ?: return
                for (index in 0 until items.length()) {
                    val item = items.optJSONObject(index) ?: continue
                    val id = item.optInt("id", 0)
                    if (id <= 0) continue
                    val key = "${if (type == TvType.Movie) "movie" else "tv"}:$id"
                    if (!seen.add(key)) continue
                    val title = item.optString(if (type == TvType.Movie) "title" else "name")
                        .ifBlank { item.optString("original_name").ifBlank { item.optString("original_title") } }
                    if (title.isBlank()) continue
                    val posterPath = item.optString("poster_path").takeIf { it.startsWith("/") }
                    val detailUrl = "$mainUrl/${if (type == TvType.Movie) "movie" else "tv"}/$id"
                    val poster = posterPath?.let { "https://image.tmdb.org/t/p/w500$it" }
                    add(if (type == TvType.Movie) {
                        newMovieSearchResponse(title, detailUrl, TvType.Movie) { posterUrl = poster }
                    } else {
                        newTvSeriesSearchResponse(title, detailUrl, TvType.TvSeries) { posterUrl = poster }
                    })
                }
            }

            val nativePayload = runCatching {
                JSONObject(app.get("$mainUrl/api/search/suggest?q=$encodedQuery", headers = headers).text)
            }.getOrNull()
            nativePayload?.let(::addNativeResults)

            // Keep full, paginated results after the site's instant suggestions.
            val movieJson = JSONObject(app.get(movieUrl, headers = headers).text)
            val tvJson = JSONObject(app.get(tvUrl, headers = headers).text)
            addTmdbResults(movieJson, TvType.Movie)
            addTmdbResults(tvJson, TvType.TvSeries)
        }
    }

    override suspend fun load(url: String): LoadResponse? {
        val isMovie = url.contains("/movie/")
        val id = Regex(if (isMovie) "/movie/(\\d+)" else "/tv/(\\d+)", RegexOption.IGNORE_CASE)
            .find(url)?.groupValues?.getOrNull(1) ?: return null
        val canonicalUrl = "$mainUrl/${if (isMovie) "movie" else "tv"}/$id"
        val doc = runCatching { app.get(canonicalUrl, headers = headers).document }.getOrNull() ?: return null
        val title = doc.selectFirst("h1")?.text()?.trim()
            ?: doc.selectFirst("meta[property=og:title]")?.attr("content")?.trim() ?: return null
        val plot = doc.selectFirst("meta[name=description]")?.attr("content")
        val poster = doc.selectFirst("meta[property=og:image]")?.attr("content")
        if (isMovie) {
            return newMovieLoadResponse(title, canonicalUrl, TvType.Movie, canonicalUrl) {
                posterUrl = poster
                this.plot = plot
            }
        }

        val episodes = mutableListOf<com.lagradost.cloudstream3.Episode>()
        val details = runCatching {
            JSONObject(app.get("https://api.themoviedb.org/3/tv/$id?language=en-US&api_key=$tmdbApiKey", headers = headers).text)
        }.getOrNull()
        val seasons = details?.optJSONArray("seasons")
        if (seasons != null) for (index in 0 until seasons.length()) {
            val seasonInfo = seasons.optJSONObject(index) ?: continue
            val season = seasonInfo.optInt("season_number", 0)
            if (season <= 0) continue
            val seasonJson = runCatching {
                JSONObject(app.get("https://api.themoviedb.org/3/tv/$id/season/$season?language=en-US&api_key=$tmdbApiKey", headers = headers).text)
            }.getOrNull() ?: continue
            val seasonEpisodes = seasonJson.optJSONArray("episodes") ?: continue
            for (episodeIndex in 0 until seasonEpisodes.length()) {
                val episodeInfo = seasonEpisodes.optJSONObject(episodeIndex) ?: continue
                val episode = episodeInfo.optInt("episode_number", 0)
                if (episode <= 0) continue
                val stillPath = episodeInfo.optString("still_path").takeIf { it.isNotBlank() && it != "null" }
                episodes.add(newEpisode("$canonicalUrl?season=$season&episode=$episode") {
                    name = episodeInfo.optString("name").ifBlank { "Episode $episode" }
                    this.season = season
                    this.episode = episode
                    this.description = episodeInfo.optString("overview").takeIf { it.isNotBlank() }
                    this.posterUrl = stillPath?.let { "https://image.tmdb.org/t/p/w500$it" }
                })
            }
        }
        return newTvSeriesLoadResponse(title, canonicalUrl, TvType.TvSeries, episodes) {
            posterUrl = poster
            this.plot = plot
        }
    }

    override suspend fun loadLinks(
        data: String,
        isCasting: Boolean,
        subtitleCallback: (SubtitleFile) -> Unit,
        callback: (com.lagradost.cloudstream3.utils.ExtractorLink) -> Unit
    ): Boolean {
        val isMovie = data.contains("/movie/")
        val id = Regex(if (isMovie) "/movie/(\\d+)" else "/tv/(\\d+)", RegexOption.IGNORE_CASE)
            .find(data)?.groupValues?.getOrNull(1) ?: return false
        val season = Regex("[?&]season=(\\d+)").find(data)?.groupValues?.getOrNull(1) ?: "1"
        val episode = Regex("[?&]episode=(\\d+)").find(data)?.groupValues?.getOrNull(1) ?: "1"
        val embedUrl = if (isMovie) "$vidriftBase/embed/movie/$id?autoplay=true" else "$vidriftBase/embed/tv/$id/$season/$episode?autoplay=true"
        val playerHeaders = headers + mapOf(
            "Referer" to embedUrl,
            "Origin" to vidriftBase
        )
        var found = false

        val embedHtml = runCatching {
            app.get(embedUrl, headers = headers + mapOf("Referer" to "$mainUrl/watch/tv")).text
        }.getOrNull()

        val embedJson = embedHtml?.let { extractJsonObject(it, "var embedMeta") }
        val meta = embedJson?.let { runCatching { JSONObject(it) }.getOrNull() }
        val streams = meta?.optJSONArray("orionStreams")
        if (streams != null) {
            for (index in 0 until streams.length()) {
                val stream = streams.optJSONObject(index) ?: continue
                val streamUrl = stream.optString("url").takeIf { it.startsWith("http") }
                    ?: stream.optString("proxyUrl").takeIf { it.startsWith("http") }
                    ?: continue
                val provider = stream.optString("provider").ifBlank { "Vidrift" }
                val label = stream.optString("name").ifBlank { provider }
                val streamType = stream.optString("type").lowercase()
                val linkType = if (streamType == "mp4") ExtractorLinkType.VIDEO else ExtractorLinkType.M3U8

                callback(newExtractorLink(name, "$name - $label", streamUrl, linkType) {
                    referer = embedUrl
                    quality = Qualities.Unknown.value
                    headers = playerHeaders
                })
                found = true

                val subtitlePath = stream.optString("subtitleListUrl")
                if (subtitlePath.isNotBlank() && subtitlePath != "null") {
                    val subtitleUrl = if (subtitlePath.startsWith("http")) {
                        subtitlePath
                    } else {
                        "$vidriftBase$subtitlePath"
                    }
                    runCatching {
                        val tracks = JSONObject(app.get(subtitleUrl, headers = playerHeaders).text)
                            .optJSONArray("tracks")
                        if (tracks != null) {
                            for (trackIndex in 0 until tracks.length()) {
                                val track = tracks.optJSONObject(trackIndex) ?: continue
                                val trackUrl = track.optString("url")
                                if (!trackUrl.startsWith("http")) continue
                                val language = track.optString("label")
                                    .ifBlank { track.optString("lang").ifBlank { "Unknown" } }
                                subtitleCallback(SubtitleFile(language, trackUrl))
                            }
                        }
                    }
                }
            }
        }

        if (!found) {
            val fallbacks = if (isMovie) listOf(
                "https://vidfast.vc/movie/$id?autoplay=true",
                "https://vidlink.pro/movie/$id?autoplay=true",
                "https://www.vidy.st/movie/$id?autoplay=true",
                "https://nxsha.space/embed/movie/$id?autoplay=true"
            ) else listOf(
                "https://vidfast.vc/tv/$id/$season/$episode?autoplay=true",
                "https://vidlink.pro/tv/$id/$season/$episode?primaryColor=white&secondaryColor=white&iconColor=white&title=false&poster=true&autoplay=true",
                "https://www.vidy.st/tv/$id/$season/$episode?color=DC2626&nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true&autoplay=true",
                "https://nxsha.space/embed/tv/$id/$season/$episode?lang=en&autoplay=true&sub=en"
            )
            fallbacks.forEach { fallback ->
                runCatching {
                    loadExtractor(fallback, subtitleCallback) {
                        found = true
                        callback(it)
                    }
                }
            }
        }

        return found
    }

    private fun extractJsonObject(source: String, marker: String): String? {
        val markerIndex = source.indexOf(marker)
        if (markerIndex < 0) return null
        val start = source.indexOf('{', markerIndex)
        if (start < 0) return null
        var depth = 0
        var inString = false
        var escaped = false
        for (index in start until source.length) {
            val char = source[index]
            if (inString) {
                when {
                    escaped -> escaped = false
                    char == '\\' -> escaped = true
                    char == '"' -> inString = false
                }
            } else {
                when (char) {
                    '"' -> inString = true
                    '{' -> depth++
                    '}' -> {
                        depth--
                        if (depth == 0) return source.substring(start, index + 1)
                    }
                }
            }
        }
        return null
    }

    private fun parseCards(doc: Document): List<SearchResponse> {
        val results = linkedMapOf<String, SearchResponse>()
        for (a in doc.select("a[href*='/tv/'], a[href*='/movie/']")) {
            val href = a.absUrl("href").ifBlank { a.attr("href") }
            val isMovie = href.contains("/movie/")
            val id = Regex(if (isMovie) "/movie/(\\d+)" else "/tv/(\\d+)", RegexOption.IGNORE_CASE)
                .find(href)?.groupValues?.getOrNull(1) ?: continue
            val key = (if (isMovie) "movie" else "tv") + id
            if (results.containsKey(key)) continue
            val card = a.parents().firstOrNull { it.selectFirst("img") != null && it.text().length < 700 } ?: a
            val image = card.selectFirst("img")
            val title = card.selectFirst("h1,h2,h3,h4")?.text()?.trim()?.takeIf { it.isNotBlank() }
                ?: a.text().trim().takeIf { it.isNotBlank() }
                ?: image?.attr("alt")?.takeIf { it.isNotBlank() } ?: continue
            val poster = image?.let {
                listOf("src", "data-src", "data-lazy-src", "data-original").map { key -> it.attr(key) }
                    .firstOrNull { value -> value.isNotBlank() && !value.startsWith("data:") }
            }
            val itemUrl = "$mainUrl/${if (isMovie) "movie" else "tv"}/$id"
            results[key] = if (isMovie) {
                newMovieSearchResponse(title, itemUrl, TvType.Movie) { posterUrl = poster }
            } else {
                newTvSeriesSearchResponse(title, itemUrl, TvType.TvSeries) { posterUrl = poster }
            }
        }
        return results.values.toList()
    }
}
