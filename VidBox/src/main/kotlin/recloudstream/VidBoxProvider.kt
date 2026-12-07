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
import com.lagradost.nicehttp.RequestBodyTypes
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import org.jsoup.nodes.Document
import java.net.URLEncoder
import java.net.URI

class VidBoxProvider : MainAPI() {
    override var mainUrl = "https://vidbox.wtf"
    override var name = "VidBox"
    override var lang = "en"
    override val hasMainPage = true
    override val supportedTypes = setOf(TvType.Movie, TvType.TvSeries)
    private val baseMainPage = listOf(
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
        "$mainUrl/search?type=movie&with_original_language=hi" to "Indian Movies"
    )

    // Each VidBox provider/media type becomes its own CloudStream home row.
    // No provider directory or artificial season/episode folder is used.
    override val mainPage = mainPageOf(
        *(baseMainPage + VidBoxProviderCatalog.entries
            .distinctBy { it.providerId }
            .sortedBy { it.displayName.lowercase() }
            .map { entry ->
                "$mainUrl/provider/${entry.providerId}" to entry.displayName
            }).toTypedArray()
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
        val providerEntry = VidBoxProviderCatalog.entries.firstOrNull {
            it.displayName.equals(request.name, ignoreCase = true)
        }
        if (providerEntry != null) {
            return getProviderCategory(page, request, providerEntry.providerId)
        }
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


    private suspend fun getProviderCategory(
        page: Int,
        request: MainPageRequest,
        providerId: Int
    ): HomePageResponse {
        val mediaTypes = VidBoxProviderCatalog.entries
            .filter { it.providerId == providerId }
            .map { it.mediaType }
            .distinct()
        if (mediaTypes.isEmpty()) return newHomePageResponse(request, emptyList(), false)

        var hasMore = false
        val items = buildList<SearchResponse> {
            for (mediaType in mediaTypes) {
                val query = "api_key=$tmdbApiKey&language=en-US&with_watch_providers=$providerId" +
                    "&watch_region=US&sort_by=popularity.desc&page=$page"
                val payload = JSONObject(
                    app.get("$tmdbBase/discover/$mediaType?$query", headers = headers).text
                )
                if (payload.has("success") && !payload.optBoolean("success", true)) {
                    throw IllegalStateException(
                        "TMDB provider catalogue error: " + payload.optString("status_message")
                    )
                }
                val results = payload.optJSONArray("results")
                    ?: throw IllegalStateException("TMDB provider response has no results array")
                hasMore = hasMore || page < payload.optInt("total_pages", page)
                for (index in 0 until results.length()) {
                    val item = results.optJSONObject(index) ?: continue
                    val id = item.optInt("id", 0)
                    if (id <= 0) continue
                    val title = item.optString(if (mediaType == "movie") "title" else "name")
                        .ifBlank { item.optString("original_title").ifBlank { item.optString("original_name") } }
                    if (title.isBlank()) continue
                    val posterPath = item.optString("poster_path").takeIf { it.startsWith("/") }
                    val poster = posterPath?.let { "https://image.tmdb.org/t/p/w500$it" }
                    val detailUrl = "$mainUrl/$mediaType/$id"
                    add(if (mediaType == "movie") {
                        newMovieSearchResponse(title, detailUrl, TvType.Movie) { posterUrl = poster }
                    } else {
                        newTvSeriesSearchResponse(title, detailUrl, TvType.TvSeries) { posterUrl = poster }
                    })
                }
            }
        }
        return newHomePageResponse(request, items, hasMore)
    }

    private suspend fun getProviderDirectory(
        page: Int,
        request: MainPageRequest
    ): HomePageResponse {
        // One combined directory: every provider ID appears once, regardless of media type.
        val providers = VidBoxProviderCatalog.entries
            .distinctBy { it.providerId }
            .sortedBy { it.displayName.lowercase() }

        val moviePayload = JSONObject(app.get(
            "$tmdbBase/watch/providers/movie?api_key=$tmdbApiKey&watch_region=US&language=en-US",
            headers = headers
        ).text)
        val tvPayload = JSONObject(app.get(
            "$tmdbBase/watch/providers/tv?api_key=$tmdbApiKey&watch_region=US&language=en-US",
            headers = headers
        ).text)
        val logoById = buildMap<Int, String> {
            for (payload in listOf(moviePayload, tvPayload)) {
                val results = payload.optJSONArray("results") ?: continue
                for (index in 0 until results.length()) {
                    val provider = results.optJSONObject(index) ?: continue
                    val id = provider.optInt("provider_id", 0)
                    val logo = provider.optString("logo_path").takeIf { it.startsWith("/") } ?: continue
                    if (id > 0) put(id, "https://image.tmdb.org/t/p/w342$logo")
                }
            }
        }

        val items = providers.map { provider ->
            val providerUrl = "$mainUrl/provider/" + provider.providerId
            newTvSeriesSearchResponse(provider.displayName, providerUrl, TvType.TvSeries) {
                posterUrl = logoById[provider.providerId]
            }
        }
        // All providers are returned together; no separate movie/TV lists or provider pagination.
        return newHomePageResponse(request, items, false)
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


    private suspend fun loadProviderPage(
        providerId: String,
        providerUrl: String
    ): LoadResponse? {
        val providerEntries = VidBoxProviderCatalog.entries.filter {
            it.providerId.toString() == providerId
        }
        if (providerEntries.isEmpty()) return null
        val providerName = providerEntries.first().displayName

        data class ProviderTitle(
            val title: String,
            val mediaType: String,
            val id: Int,
            val posterUrl: String?,
            val overview: String?,
            val popularity: Double
        )

        val providerTitles = mutableListOf<ProviderTitle>()
        val availableMediaTypes = providerEntries.map { it.mediaType }.distinct()
        for (mediaType in availableMediaTypes) {
            val endpoint = "discover/$mediaType"
            val query = "api_key=$tmdbApiKey&language=en-US&with_watch_providers=$providerId&watch_region=US&sort_by=popularity.desc"
            val firstPage = JSONObject(app.get("$tmdbBase/$endpoint?$query&page=1", headers = headers).text)
            val totalPages = firstPage.optInt("total_pages", 1).coerceIn(1, 5)
            for (cataloguePage in 1..totalPages) {
                val payload = if (cataloguePage == 1) firstPage else JSONObject(
                    app.get("$tmdbBase/$endpoint?$query&page=$cataloguePage", headers = headers).text
                )
                val results = payload.optJSONArray("results") ?: continue
                for (index in 0 until results.length()) {
                    val item = results.optJSONObject(index) ?: continue
                    val id = item.optInt("id", 0)
                    if (id <= 0) continue
                    val title = item.optString(if (mediaType == "movie") "title" else "name")
                        .ifBlank { item.optString("original_name").ifBlank { item.optString("original_title") } }
                    if (title.isBlank()) continue
                    val posterPath = item.optString("poster_path").takeIf { it.startsWith("/") }
                    providerTitles.add(ProviderTitle(
                        title,
                        mediaType,
                        id,
                        posterPath?.let { "https://image.tmdb.org/t/p/w500$it" },
                        item.optString("overview").takeIf { it.isNotBlank() },
                        item.optDouble("popularity", 0.0)
                    ))
                }
            }
        }

        val uniqueTitles = providerTitles
            .distinctBy { it.mediaType + ":" + it.id }
            .sortedByDescending { it.popularity }
        if (uniqueTitles.isEmpty()) return null

        // CloudStream has no generic folder LoadResponse. Keep this catalogue in one flat season,
        // rather than turning API pagination into artificial seasons.
        val episodes = uniqueTitles.mapIndexed { index, item ->
            val contentUrl = if (item.mediaType == "movie") {
                "$mainUrl/movie/" + item.id
            } else {
                "$mainUrl/tv/" + item.id + "?season=1&episode=1"
            }
            newEpisode(contentUrl) {
                name = item.title
                season = 1
                episode = index + 1
                description = item.overview
                posterUrl = item.posterUrl
            }
        }
        return newTvSeriesLoadResponse(providerName, providerUrl, TvType.TvSeries, episodes) {
            plot = "Movies and TV series available from " + providerName + ". Titles are shown in one flat list."
        }
    }

    override suspend fun load(url: String): LoadResponse? {
        val providerMatch = Regex("/provider/(\\d+)", RegexOption.IGNORE_CASE).find(url)
        if (providerMatch != null) {
            return loadProviderPage(providerMatch.groupValues[1], url)
        }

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
        val mediaType = if (isMovie) "movie" else "tv"
        val id = Regex(if (isMovie) "/movie/(\\d+)" else "/tv/(\\d+)", RegexOption.IGNORE_CASE)
            .find(data)?.groupValues?.getOrNull(1) ?: return false
        val season = Regex("[?&]season=(\\d+)").find(data)?.groupValues?.getOrNull(1) ?: "1"
        val episode = Regex("[?&]episode=(\\d+)").find(data)?.groupValues?.getOrNull(1) ?: "1"
        val detailUrl = "$mainUrl/$mediaType/$id"
        val watchPageUrl = "$mainUrl/watch/$mediaType"
        val returnTo = if (isMovie) "/movie/$id" else "/tv/$id?season=$season&episode=$episode"
        val watchHeaders = headers + mapOf("Referer" to detailUrl)

        // VidBox returns 404 for /watch/{type} until this session has been started.
        val sessionPayload = JSONObject()
            .put("type", mediaType)
            .put("id", id)
            .put("season", season.toIntOrNull() ?: 1)
            .put("episode", episode.toIntOrNull() ?: 1)
            .put("context", "start")
            .put("returnTo", returnTo)
        runCatching {
            app.post(
                "$mainUrl/api/watch/start",
                requestBody = sessionPayload.toString().toRequestBody(RequestBodyTypes.JSON.toMediaTypeOrNull()),
                headers = watchHeaders
            )
        }
        runCatching { app.get(watchPageUrl, headers = watchHeaders) }

        val embedUrl = if (isMovie) {
            "$vidriftBase/embed/movie/$id?autoplay=true"
        } else {
            "$vidriftBase/embed/tv/$id/$season/$episode?autoplay=true"
        }
        val playerHeaders = headers + mapOf(
            "Referer" to watchPageUrl,
            "Origin" to vidriftBase,
            "x-embed-parent" to mainUrl
        )
        // The embed endpoint is fetched with the watch-page referer, but media and
        // subtitle requests must carry the embed page as Referer (same as browser playback).
        val streamHeaders = playerHeaders + mapOf("Referer" to embedUrl)
        var found = false

        // Vidrift may expose the Orion stream list directly; relative URLs must be resolved.
        val embedHtml = runCatching {
            app.get(embedUrl, headers = playerHeaders).text
        }.getOrNull()
        val embedJson = embedHtml?.let { extractJsonObject(it, "var embedMeta") }
        val meta = embedJson?.let { runCatching { JSONObject(it) }.getOrNull() }
        val streams = meta?.optJSONArray("orionStreams")
        if (streams != null) {
            for (index in 0 until streams.length()) {
                val stream = streams.optJSONObject(index) ?: continue
                val rawStreamUrl = stream.optString("url").takeIf { it.isNotBlank() && it != "null" }
                    ?: stream.optString("proxyUrl").takeIf { it.isNotBlank() && it != "null" }
                    ?: continue
                val streamUrl = runCatching { URI(embedUrl).resolve(rawStreamUrl).toString() }.getOrDefault(rawStreamUrl)
                if (!streamUrl.startsWith("http")) continue
                val provider = stream.optString("provider").ifBlank { "Vidrift" }
                val label = stream.optString("name").ifBlank { provider }
                val streamType = stream.optString("type").lowercase()
                val linkType = if (streamType == "mp4") ExtractorLinkType.VIDEO else ExtractorLinkType.M3U8

                callback(newExtractorLink(name, "Vidrift - $label", streamUrl, linkType) {
                    referer = embedUrl
                    quality = Qualities.Unknown.value
                    headers = streamHeaders
                })
                found = true

                val subtitlePath = stream.optString("subtitleListUrl")
                if (subtitlePath.isNotBlank() && subtitlePath != "null") {
                    val subtitleUrl = runCatching { URI(embedUrl).resolve(subtitlePath).toString() }
                        .getOrDefault(subtitlePath)
                    runCatching {
                        val tracks = JSONObject(app.get(subtitleUrl, headers = streamHeaders).text)
                            .optJSONArray("tracks")
                        if (tracks != null) {
                            for (trackIndex in 0 until tracks.length()) {
                                val track = tracks.optJSONObject(trackIndex) ?: continue
                                val rawTrackUrl = track.optString("url")
                                if (rawTrackUrl.isBlank()) continue
                                val trackUrl = runCatching { URI(subtitleUrl).resolve(rawTrackUrl).toString() }
                                    .getOrDefault(rawTrackUrl)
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

        // Some VidBox providers require IMDb rather than TMDB IDs.
        val externalIdsUrl = "$tmdbBase/$mediaType/$id/external_ids?api_key=$tmdbApiKey"
        val imdbId = runCatching {
            JSONObject(app.get(externalIdsUrl, headers = headers).text).optString("imdb_id")
        }.getOrNull().orEmpty()

        // VidBox's primary server order comes first; extra providers follow.
        // CloudStream auto-starts the first extracted link and keeps all other
        // successfully extracted links available in the source selector.
        val serverUrls = if (isMovie) movieServerUrls(id, imdbId) else tvServerUrls(id, season, episode)
        val seenServers = mutableSetOf(embedUrl)
        for ((serverName, serverUrl) in serverUrls) {
            if (!seenServers.add(serverUrl)) continue
            var serverProducedLink = false
            runCatching {
                loadExtractor(serverUrl, watchPageUrl, subtitleCallback) { extracted ->
                    callback(extracted)
                    found = true
                    serverProducedLink = true
                }
            }
            if (!serverProducedLink) {
                runCatching {
                    VidBoxServerExtractors.extract(
                        serverName, serverUrl, mediaType, id, season, episode,
                        watchHeaders, subtitleCallback
                    ) { extracted ->
                        callback(extracted)
                        found = true
                        serverProducedLink = true
                    }
                }
            }
        }

        // The site’s Hdmovies embed endpoint also requires the IMDb ID.
        if (imdbId.startsWith("tt")) {
            val hdmoviesUrl = "$mainUrl/api/hdmovies/embed?type=$mediaType&id=$imdbId"
            val iframeUrl = runCatching {
                app.get(hdmoviesUrl, headers = watchHeaders).document.selectFirst("iframe")
                    ?.absUrl("src")?.takeIf { it.startsWith("http") }
            }.getOrNull()
            if (iframeUrl != null) {
                runCatching {
                    loadExtractor(iframeUrl, hdmoviesUrl, subtitleCallback) { extracted ->
                        callback(extracted)
                        found = true
                    }
                }
            }
        }

        return found
    }

    private fun tvServerUrls(id: String, season: String, episode: String): List<Pair<String, String>> {
        val path = "$id/$season/$episode"
        return listOf(
            "Premium" to "https://www.vidy.st/tv/$path?color=DC2626&nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true&autoplay=true",
            "4K" to "$vidriftBase/embed/tv/$path?autoplay=true",
            "Echo" to "https://vidlink.pro/tv/$path?primaryColor=white&secondaryColor=white&iconColor=white&title=false&poster=true&autoplay=true",
            "Vidfast" to "https://vidfast.vc/tv/$path?autoplay=true",
            "Nxsha" to "https://nxsha.space/embed/tv/$path?lang=en&autoplay=true&sub=en",
            "Max" to "https://ythd.org/embed/$id/$season-$episode",
            "Vidpro" to "https://vixsrc.to/tv/$path",
            "V2" to "https://vaplayer.ru/embed/tv/$path?autoplay=true",
            "Vidspark" to "https://vidnest.pro/tv/$path?autoplay=true",
            "Vidcore" to "https://vidcore.net/tv/$path?autoPlay=true&sub=en",
            "Rock" to "https://vidrock.net/embed/tv/$path?autoplay=true&nextbutton=false&episodeselector=false",
            "Primesrc" to "https://primesrc.me/embed/tv?tmdb=$id&season=$season&episode=$episode",
            "2Embed" to "https://www.2embed.stream/embed/tv/$path",
            "Cinemaos" to "https://cinemaos.tech/player/$path",
            "Prime" to "https://nxsha.space/embed/tv/$path?lang=en&autoplay=true&one_server=true&server=OrVid-%5BMulti-Lang%5D",
            "Netflix" to "https://nxsha.space/embed/tv/$path?lang=en&autoplay=true&one_server=true&server=ZetPly-%5BMulti-Lang%5D",
            "Hotstar" to "https://nxsha.space/embed/tv/$path?lang=en&autoplay=true&one_server=true&server=QsPly-%5BMulti-Lang%5D",
            "Vidnest" to "https://vidnest.fun/tv/$path",
            "Tongo" to "https://www.nontongo.win/embed/tv/$path",
            "Mplay" to "https://rozgarlelo.modiplay.xyz/embed/tmdb/tv?id=$id&s=$season&e=$episode",
            "Xpass" to "https://play.xpass.top/e/tv/$path",
            "Bravo" to "https://moviesapi.vip/tv/$path",
            "Vidking" to "https://www.vidking.net/embed/tv/$path?autoplay=true&episodeSelector=true",
            "111" to "https://111movies.net/tv/$path",
            "Jade" to "https://superflixapi.lifestyle/serie/$path",
            "French" to "https://frembed.uno/embed/serie/$id?sa=$season&epi=$episode",
            "Spanish" to "https://nxsha.space/embed/tv/$path?lang=es&autoplay=true&sub=es",
            "Hindi" to "https://nxsha.space/embed/tv/$path?lang=hindi&autoplay=true",
            "Tamil" to "https://nxsha.space/embed/tv/$path?lang=tamil&autoplay=true",
            "Telugu" to "https://nxsha.space/embed/tv/$path?lang=telugu&autoplay=true",
            "Arabic" to "https://nxsha.space/embed/tv/$path?lang=ar&autoplay=true&sub=ar",
            "French 2" to "https://nxsha.space/embed/tv/$path?lang=fr&autoplay=true&sub=fr",
            "Brazil" to "https://nxsha.space/embed/tv/$path?lang=pt&autoplay=true&sub=pt",
            "Russian" to "https://nxsha.space/embed/tv/$path?lang=ru&autoplay=true&sub=ru",
            "German" to "https://nxsha.space/embed/tv/$path?lang=de&autoplay=true&sub=de",
            "Italy" to "https://vixsrc.to/tv/$path?lang=it",
            "Italy 2" to "https://nxsha.space/embed/tv/$path?lang=it&autoplay=true&sub=it",
            "Japan" to "https://nxsha.space/embed/tv/$path?lang=ja&autoplay=true&sub=ja",
            "Polish" to "https://nxsha.space/embed/tv/$path?lang=pl&autoplay=true&sub=pl",
            "Portuguese" to "https://nxsha.space/embed/tv/$path?lang=pt&autoplay=true&sub=pt",
            "Thai" to "https://nxsha.space/embed/tv/$path?lang=th&autoplay=true&sub=th",
            "Turkish" to "https://nxsha.space/embed/tv/$path?lang=tr&autoplay=true&sub=tr",
            "Rive" to "https://www.rivestream.app/embed?type=tv&id=$id&season=$season&episode=$episode",
            "Flicky" to "https://flicky.host/embed/tv/?id=$id/$season/$episode",
            "Peachify" to "https://peachify.top/embed/tv/$path?autoplay=true&sub=English"
        )
    }

    private fun movieServerUrls(id: String, imdbId: String): List<Pair<String, String>> {
        val sources = mutableListOf(
            // VidBox's default provider order.
            "Premium" to "https://www.vidy.st/movie/$id?color=DC2626&autoplay=true",
            "4K" to "$vidriftBase/embed/movie/$id?autoplay=true",
            "Echo" to "https://vidlink.pro/movie/$id?primaryColor=white&secondaryColor=white&iconColor=white&title=false&poster=true&autoplay=true",
            "Vidfast" to "https://vidfast.vc/movie/$id?autoplay=true",
            "Nxsha" to "https://nxsha.space/embed/movie/$id?lang=en&autoplay=true&sub=en",

            // Extended TMDB providers.
            "Max" to "https://ythd.org/embed/$id",
            "Vidpro" to "https://vixsrc.to/movie/$id",
            "V2" to "https://vaplayer.ru/embed/movie/$id?autoplay=true",
            "Vidspark" to "https://vidnest.pro/movie/$id?autoplay=true",
            "Vidcore" to "https://vidcore.net/movie/$id?autoPlay=true&sub=en",
            "Rock" to "https://vidrock.net/embed/movie/$id?autoplay=true",
            "2Embed" to "https://2embed.stream/embed/movie/$id",
            "Cinemaos" to "https://cinemaos.tech/player/$id",
            "Prime" to "https://nxsha.space/embed/movie/$id?lang=en&autoplay=true&one_server=true&server=OrVid-%5BMulti-Lang%5D",
            "Netflix" to "https://nxsha.space/embed/movie/$id?lang=en&autoplay=true&one_server=true&server=ZetPly-%5BMulti-Lang%5D",
            "Hotstar" to "https://nxsha.space/embed/movie/$id?lang=en&autoplay=true&one_server=true&server=QsPly-%5BMulti-Lang%5D",
            "Vidnest" to "https://vidnest.fun/movie/$id",
            "Tongo" to "https://www.NontonGo.win/embed/movie/$id",
            "Echo" to "https://vidlink.pro/movie/$id?primaryColor=white&secondaryColor=white&iconColor=white&title=false&poster=true&autoplay=true",
            "Mplay" to "https://rozgarlelo.modiplay.xyz/embed/tmdb/movie?id=$id",
            "Bravo" to "https://moviesapi.vip/movie/$id",
            "Vidking" to "https://www.vidking.net/embed/movie/$id?autoplay=true",
            "111" to "https://111movies.net/movie/$id",
            "Jade" to "https://superflixapi.lifestyle/filme/$id",
            "French" to "https://frembed.uno/embed/movie/$id",

            // Language-specific variants published in VidBox's provider configuration.
            "Spanish" to "https://nxsha.space/embed/movie/$id?lang=es&autoplay=true&sub=es",
            "Hindi" to "https://nxsha.space/embed/movie/$id?lang=hindi&autoplay=true",
            "Tamil" to "https://nxsha.space/embed/movie/$id?lang=tamil&autoplay=true",
            "Telugu" to "https://nxsha.space/embed/movie/$id?lang=telugu&autoplay=true",
            "Arabic" to "https://nxsha.space/embed/movie/$id?lang=ar&autoplay=true&sub=ar",
            "French 2" to "https://nxsha.space/embed/movie/$id?lang=fr&autoplay=true&sub=fr",
            "Brazil" to "https://nxsha.space/embed/movie/$id?lang=pt&autoplay=true&sub=pt",
            "Russian" to "https://nxsha.space/embed/movie/$id?lang=ru&autoplay=true&sub=ru",
            "German" to "https://nxsha.space/embed/movie/$id?lang=de&autoplay=true&sub=de",
            "Italy" to "https://vixsrc.to/movie/$id?lang=it",
            "Italy 2" to "https://nxsha.space/embed/movie/$id?lang=it&autoplay=true&sub=it",
            "Japan" to "https://nxsha.space/embed/movie/$id?lang=ja&autoplay=true&sub=ja",
            "Polish" to "https://nxsha.space/embed/movie/$id?lang=pl&autoplay=true&sub=pl",
            "Portuguese" to "https://nxsha.space/embed/movie/$id?lang=pt&autoplay=true&sub=pt",
            "Thai" to "https://nxsha.space/embed/movie/$id?lang=th&autoplay=true&sub=th",
            "Turkish" to "https://nxsha.space/embed/movie/$id?lang=tr&autoplay=true&sub=tr",
            "Rive" to "https://www.rivestream.app/embed?type=movie&id=$id",
            "Flicky" to "https://flicky.host/embed/movie/?id=$id",
            "Peachify" to "https://peachify.top/embed/movie/$id?autoplay=true&sub=English"
        )

        // These two servers are explicitly IMDb-based in VidBox's source config.
        if (imdbId.startsWith("tt")) {
            sources.add("Primesrc" to "https://primesrc.me/embed/movie?imdb=$imdbId")
            sources.add("Xpass" to "https://play.xpass.top/e/movie/$imdbId")
        }
        return sources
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
