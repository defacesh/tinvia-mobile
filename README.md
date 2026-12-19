# TINVIA Mobile

TINVIA is a fast, local-first music player for Android. It plays the audio files already on your device and can open audio files shared from other apps.

Built with Expo (prebuild) + React Native (JavaScript) and `react-native-track-player` for background playback.

- Turkish, user-focused README: [README.tr.md](./README.tr.md)
- Android package: `io.github.defacesh.tinviamobile`

## Features

- Scans device audio via Android MediaStore (native module) and caches the library in SQLite.
- Songs, albums, artists, favorites and playlists, with album/artist detail screens.
- Grouped search (songs / albums / artists).
- Queue management (reorder, remove, clear), shuffle, repeat, playback speed, sleep timer.
- Session restore: your queue and position survive an app restart.
- Background playback with a media notification and lock-screen controls.
- Synced lyrics (LRCLIB): LRC parsing, active-line highlighting, full-screen lyrics.
- Opens `content://` / `file://` audio via Android "Open with", with temporary (ephemeral) queues that are never added to the library automatically.
- Home-screen widgets (bar, compact, artwork) with play/pause/next/previous without opening the app.
- Dark/light/system theme, accent colors, TR/EN UI, mini-player and navbar layout options.

## Screenshots

Screenshots live in [screenshots/](./screenshots).

## Development

Requirements: Node.js, Android SDK, a USB-connected device with developer mode.

```bash
npm install
npx expo start --dev-client --port 8083 --localhost   # Metro
npx expo run:android                                  # build + install
adb reverse tcp:8083 tcp:8083                          # Metro over USB
```

## Build

```bash
npx expo prebuild -p android --no-install
cd android
./gradlew app:assembleDebug -PreactNativeArchitectures=arm64-v8a
./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The release workflow (`.github/workflows/release.yml`) builds the APK on `v*` tags and publishes a GitHub Release.

## Native code

`android/` is generated and git-ignored. Native additions are injected by the local Expo config plugin:

- `plugins/withTinviaNative.js`
- `plugins/tinvia-native/` (Kotlin templates + widget resources)

## Privacy

No telemetry, no ads, no tracking SDKs. Lyrics and artist images are fetched from public APIs only while the related feature is used.

## License

See [LICENSE](./LICENSE).
