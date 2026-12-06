# VidBox CloudStream

CloudStream provider for the TV catalogue at https://vidbox.wtf.

## Current status

- TV catalogue and detail routes have been inspected.
- Seasons and episode metadata are fetched from TMDB.
- Playback uses the Vidrift embed configuration exposed by VidBox. The provider extracts direct Orion MP4 stream URLs and subtitle tracks from the embed page.
- CI confirms that the Vidrift media endpoint returns HTTP 206 with `video/mp4` for a byte-range request.
- Playback inside the CloudStream Android app has not yet been manually confirmed.

## Install

This GitHub repository is currently **private**. CloudStream cannot use its repository URL as a public extension repository while it remains private.

To install manually:
1. Open the repository's Actions page while signed into GitHub.
2. Open the latest successful **Build VidBox CloudStream plugin** run.
3. Download the `VidBox-CloudStream` artifact and extract `VidBox.cs3`.
4. Open the `.cs3` file with CloudStream.

The repository can be made public if you explicitly want a normal repository URL that CloudStream can fetch without GitHub authentication.

## Build

The GitHub Actions workflow uses:
- JDK 17
- Gradle 8.12
- Android Gradle Plugin 8.7.3
- Kotlin Gradle Plugin 2.3.0
- Android SDK 35
- Current CloudStream Gradle plugin and library snapshots

The workflow compiles the plugin, creates `plugins.json`, uploads the `.cs3` artifact, and publishes generated files to the `builds` branch.

## Compatibility

The entry point uses the current CloudStream `BasePlugin` API and registers `VidBoxProvider` through `registerMainAPI`.
