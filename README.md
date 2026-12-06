# VidBox CloudStream

CloudStream provider source for the TV catalogue at https://vidbox.wtf.

## Build

Requires JDK 17, Android SDK 35 and Gradle 8.9.

```bash
gradle make
```

GitHub Actions builds the `.cs3` plugin on pushes to `main`. The generated artifact is available from the Actions run.

## Current limitations

The provider reads catalogue/detail data from server-rendered HTML and serialized page data. Playback resolution depends on VidBox exposing a supported iframe or source in its watch response. Live playback and a successful Gradle build have not yet been independently verified; do not treat this source as a confirmed working release.


Build workflow updated to use the current Android SDK setup action.
