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
import com.lagradost.cloudstream3.toNewSearchResponseList
import com.lagradost.cloudstream3.utils.ExtractorLink
import com.lagradost.cloudstream3.utils.loadExtractor
import org.jsoup.nodes.Document
import java.net.URLEncoder

class VidBoxProvider : MainAPI() {
    override var mainUrl = "https://vidbox.wtf"
    override var name = "VidBox"
    override var lang = "en"
    override val hasMainPage = true
    override val supportedTypes = setOf(TvType.TvSeries)

    private val headers = mapOf(
        "User-Agent" to "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
        "Accept-Language" to "en-US,en;q=0.9"
    )
    private val idRegex = Regex("/tv/(\\d+)", RegexOption.IGNORE_CASE)

    override suspend fun getMainPage(page: Int, request: MainPageRequest): HomePageResponse? {
        val url = if (page <= 1) "$mainUrl/home" else "$mainUrl/search?type=tv&page=$page"
        val doc = runCatching { app.get(url, headers = headers).document }.getOrNull() ?: return null
        val items = parseCards(doc)
        if (items.isEmpty()) return null
        return newHomePageResponse(listOf(HomePageList("TV Shows", items, true)), false)
    }

    override suspend fun search(query: String, page: Int): SearchResponseList? {
        val q = URLEncoder.encode(query, "UTF-8")
        val doc = runCatching {
            app.get("$mainUrl/search?type=tv&query=$q&page=$page", headers = headers).document
        }.getOrNull() ?: return emptyList<SearchResponse>().toNewSearchResponseList()
        return parseCards(doc).toNewSearchResponseList()
    }

    override suspend fun load(url: String): LoadResponse? {
        val id = idRegex.find(url)?.groupValues?.getOrNull(1) ?: return null
        val doc = runCatching { app.get("$mainUrl/tv/$id", headers = headers).document }.getOrNull() ?: return null
        val title = doc.selectFirst("h1")?.text()?.trim()
            ?: doc.selectFirst("meta[property=og:title]")?.attr("content")?.trim()
            ?: return null
        val plot = doc.selectFirst("meta[name=description]")?.attr("content")
        val poster = doc.selectFirst("meta[property=og:image]")?.attr("content")
        val scripts = doc.select("script").joinToString("\n") { it.data().ifBlank { it.html() } }
        val seasons = Regex("(?i)season_number\\s*[:=]\\s*(\\d+)").findAll(scripts)
            .mapNotNull { it.groupValues[1].toIntOrNull() }.distinct().toList().ifEmpty { listOf(1) }
        val episodes = mutableListOf<com.lagradost.cloudstream3.Episode>()
        val countMatches = Regex("(?s)season_number\\s*[:=]\\s*(\\d+).{0,500}?episode_count\\s*[:=]\\s*(\\d+)")
        for (match in countMatches.findAll(scripts)) {
            val season = match.groupValues[1].toIntOrNull() ?: continue
            val count = match.groupValues[2].toIntOrNull()?.coerceIn(0, 100) ?: continue
            for (ep in 1..count) episodes.add(newEpisode("$mainUrl/tv/$id?season=$season&episode=$ep") {
                name = "Episode $ep"
                this.season = season
                episode = ep
            })
        }
        if (episodes.isEmpty()) {
            val maxSeason = seasons.maxOrNull() ?: 1
            for (season in 1..maxSeason) {
                val number = Regex("(?i)S$season\\s*E(\\d+)").findAll(doc.text())
                    .mapNotNull { it.groupValues[1].toIntOrNull() }.maxOrNull() ?: 0
                for (ep in 1..number) episodes.add(newEpisode("$mainUrl/tv/$id?season=$season&episode=$ep") {
                    name = "Episode $ep"
                    this.season = season
                    episode = ep
                })
            }
        }
        return newTvSeriesLoadResponse(title, "$mainUrl/tv/$id", TvType.TvSeries, episodes) {
            posterUrl = poster
            this.plot = plot
        }
    }

    override suspend fun loadLinks(
        data: String,
        isCasting: Boolean,
        subtitleCallback: (SubtitleFile) -> Unit,
        callback: (ExtractorLink) -> Unit
    ): Boolean {
        val id = idRegex.find(data)?.groupValues?.getOrNull(1) ?: return false
        val season = Regex("[?&]season=(\\d+)").find(data)?.groupValues?.getOrNull(1) ?: "1"
        val episode = Regex("[?&]episode=(\\d+)").find(data)?.groupValues?.getOrNull(1) ?: "1"
        val returnTo = URLEncoder.encode("/tv/$id?season=$season&episode=$episode", "UTF-8")
        val watch = "$mainUrl/watch/tv"
        val response = runCatching {
            app.get(watch, headers = headers + mapOf(
                "Referer" to "$mainUrl/tv/$id",
                "Cookie" to "vidbox-watch-return-to=$returnTo"
            ))
        }.getOrNull() ?: return false
        val doc = response.document
        val candidates = linkedSetOf<String>()
        for (element in doc.select("iframe[src], iframe[data-src], video[src], source[src], [data-embed-url]")) {
            val raw = listOf("src", "data-src", "data-embed-url").map { element.attr(it) }
                .firstOrNull { it.isNotBlank() } ?: continue
            val candidate = when {
                raw.startsWith("//") -> "https:$raw"
                raw.startsWith("/") -> "$mainUrl$raw"
                else -> raw
            }
            if (candidate.startsWith("http") && !candidate.startsWith(mainUrl)) candidates.add(candidate)
        }
        var found = false
        candidates.forEach { candidate ->
            runCatching {
                loadExtractor(candidate, subtitleCallback) {
                    found = true
                    callback(it)
                }
            }
        }
        return found
    }

    private fun parseCards(doc: Document): List<SearchResponse> {
        val results = linkedMapOf<String, SearchResponse>()
        for (a in doc.select("a[href*='/tv/']")) {
            val href = a.absUrl("href").ifBlank { a.attr("href") }
            val id = idRegex.find(href)?.groupValues?.getOrNull(1) ?: continue
            if (results.containsKey(id)) continue
            val card = a.parents().firstOrNull { it.selectFirst("img") != null && it.text().length < 700 } ?: a
            val image = card.selectFirst("img")
            val title = card.selectFirst("h1,h2,h3,h4")?.text()?.trim()
                ?.takeIf { it.isNotBlank() }
                ?: a.text().trim().takeIf { it.isNotBlank() }
                ?: image?.attr("alt")?.takeIf { it.isNotBlank() }
                ?: continue
            val poster = image?.let {
                listOf("src", "data-src", "data-lazy-src").map { key -> it.attr(key) }
                    .firstOrNull { value -> value.isNotBlank() && !value.startsWith("data:") }
            }
            results[id] = newTvSeriesSearchResponse(title, "$mainUrl/tv/$id") {
                posterUrl = poster
            }
        }
        return results.values.toList()
    }
}
