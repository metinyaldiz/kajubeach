# VidBox test results

## Build

- GitHub Actions compiles the plugin successfully.
- The workflow creates `VidBox.cs3` and `plugins.json`.
- The compiled package is published to the `builds` branch.
- The plugin version is 2.

## Live-site checks

Test title: **The 8 Show** (TMDB TV ID `156484`), season 1, episode 1.

| Check | Result |
|---|---|
| `/home` | HTTP 200 |
| `/search?type=tv&query=The 8 Show&page=1` | HTTP 200 |
| `/tv/156484` | HTTP 200 |
| `POST /api/watch/start` | HTTP 200; returns watch-session cookies |
| `/watch/tv` without a session | HTTP 404 |
| `/watch/tv` after starting a session | HTTP 200 |
| Vidrift TV embed page | HTTP 200 |
| Vidrift Orion MP4 range request | HTTP 206, `video/mp4` |
| Hdmovies iframe host | HTTP 404 in the test |
| Vidy, Vidrift, Vidlink, Vidfast, Nxsha embed pages | HTTP 200 |

## Provider implementation

- Search and catalogue pages are parsed from VidBox HTML.
- Seasons and episodes are retrieved from TMDB using the public API key exposed by VidBox's frontend.
- Playback opens Vidrift's configured TV embed page, parses its `embedMeta` JSON, and emits the direct Orion MP4 stream URLs.
- Subtitle tracks are retrieved from the stream's subtitle-list endpoint.
- If Vidrift does not return a direct stream, the provider tries Vidfast, Vidlink, Vidy, and Nxsha through CloudStream's extractor registry.

## Remaining verification

HTTP 206 confirms that the media server serves a valid MP4 byte range. It does **not** prove that the CloudStream app's ExoPlayer can play every returned stream or subtitle. A real in-app playback test is still required.
