package recloudstream

/**
 * Streaming services shown in VidBox's Streaming Providers directory.
 * Provider IDs are TMDB watch-provider IDs. The directory has separate
 * movie and TV views, so every service is represented for both media types.
 */
internal data class VidBoxProviderEntry(
    val providerId: Int,
    val displayName: String,
    val mediaType: String,
    val categoryName: String
)

internal object VidBoxProviderCatalog {
    val entries: List<VidBoxProviderEntry> = listOf(
        VidBoxProviderEntry(8, "Netflix", "movie", "Netflix - Movies"),
        VidBoxProviderEntry(337, "Disney+", "movie", "Disney+ - Movies"),
        VidBoxProviderEntry(350, "Apple TV+", "movie", "Apple TV+ - Movies"),
        VidBoxProviderEntry(9, "Prime Video", "movie", "Prime Video - Movies"),
        VidBoxProviderEntry(1899, "Max", "movie", "Max - Movies"),
        VidBoxProviderEntry(15, "Hulu", "movie", "Hulu - Movies"),
        VidBoxProviderEntry(283, "Crunchyroll", "movie", "Crunchyroll - Movies"),
        VidBoxProviderEntry(155, "History", "movie", "History - Movies"),

        VidBoxProviderEntry(8, "Netflix", "tv", "Netflix - Series"),
        VidBoxProviderEntry(337, "Disney+", "tv", "Disney+ - Series"),
        VidBoxProviderEntry(350, "Apple TV+", "tv", "Apple TV+ - Series"),
        VidBoxProviderEntry(9, "Prime Video", "tv", "Prime Video - Series"),
        VidBoxProviderEntry(1899, "Max", "tv", "Max - Series"),
        VidBoxProviderEntry(15, "Hulu", "tv", "Hulu - Series"),
        VidBoxProviderEntry(283, "Crunchyroll", "tv", "Crunchyroll - Series"),
        VidBoxProviderEntry(155, "History", "tv", "History - Series")
    )
}
