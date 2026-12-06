# VidBox CloudStream

CloudStream 3 provider project for the TV catalogue at https://vidbox.wtf.

## Install

Add this repository URL in CloudStream:

`https://raw.githubusercontent.com/metinyaldiz/kajubeach/builds/repo.json`

The `builds` branch is populated by GitHub Actions with the compiled `.cs3` plugin and `plugins.json` index.

## Build

This project follows the official CloudStream plugin template toolchain:
- JDK 11 for Gradle / the legacy CloudStream Gradle plugin
- Android SDK platform 30 and build-tools 30.0.3
- Gradle 7.4.2
- Android Gradle Plugin 7.0.4 and Kotlin Gradle Plugin 1.7.10

GitHub Actions builds the plugin, creates the repository index, uploads a build artifact, and publishes the repository files to the `builds` branch.

## Compatibility and verification

The project uses the official CloudStream plugin Gradle plugin, the `@CloudstreamPlugin` entry-point annotation, and `Plugin.registerMainAPI` registration pattern from the CloudStream plugin template.

A successful compilation verifies packaging/API compatibility, but does not by itself prove that VidBox's live catalogue or playback endpoints are stable. Those require live-site tests in CloudStream.
