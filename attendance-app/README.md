# Attendance Kiosk (Android)

Native Kotlin/Compose APK that mirrors the web `/tablet` page — employees tap their name to clock in/out against the existing `/api/tablet-attendance/*` endpoints. Designed to run fullscreen on a landscape tablet.

## Prerequisites

- **Android Studio** — version that ships AGP **9.1.1** and Kotlin **2.2.10** (currently a canary/beta channel).
- **JDK 11+** — bundled with Android Studio (`.../Android Studio/jbr`).
- The backend API reachable from the tablet's network.

## First-time setup

1. `File → Open` → `attendance-app/` (not the repo root).
2. Let Gradle sync — first run downloads Compose + Kotlin.
3. Copy `keystore.properties.example` → `keystore.properties` only if you plan to build release APKs (see "Release build" below). Debug builds don't need it.
4. Edit `local.properties` and set your URLs:

   ```
   API_BASE_URL_TEST=https://<your-test-host>/api
   API_BASE_URL_LIVE=https://<your-prod-host>/api
   ```

   Defaults to `http://10.0.2.2:5001/api` (the emulator's route to the host's `localhost:5001`) if unset.

## Running

- **Emulator:** create a Tablet AVD (API 26+), pick it in the toolbar dropdown, click ▶ Run 'app'.
- **Physical tablet:** enable USB debugging, plug in, pick it in the toolbar, ▶ Run.

## Features

- Employee grid grouped by first letter, with clickable alphabet sidebar.
- Prefix search (matches start of first or last name, not substring).
- Sign-in: now / custom time (custom time requires a mandatory motive).
- Sign-out: now / custom time + optional notes; both paths require a handwritten signature.
- Runtime switch between **Live** and **Test** environments (cloud / beaker icon in the header) without reinstalling.
- Theme (light / dark) and language (RO / EN) toggles persist via DataStore.
- Auto-restarts the Activity at 05:00 and 22:00 local time for kiosk hygiene.

## Release build

1. Generate a keystore once (back it up — needed for every future update):

   ```powershell
   & "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkey -v `
       -keystore attendance-app\attendance-release.jks `
       -keyalg RSA -keysize 2048 -validity 10000 `
       -alias attendance
   ```

2. Create `attendance-app/keystore.properties` (gitignored) from the `.example` file, pointing at `attendance-release.jks` with the passwords you just set.

3. Build:

   ```powershell
   cd attendance-app
   .\gradlew.bat assembleRelease
   ```

   Output: `attendance-app/app/build/outputs/apk/release/app-release.apk`.

4. Install on the tablet:

   ```powershell
   adb install -r attendance-app\app\build\outputs\apk\release\app-release.apk
   ```

   Or transfer the APK to the tablet and open it with a file manager (the tablet will prompt to allow install from unknown sources the first time).

## Network security

Cleartext HTTP is allowed only in **debug** builds. Release builds enforce HTTPS — make sure `API_BASE_URL_TEST` / `API_BASE_URL_LIVE` are HTTPS URLs before you ship the APK to a real tablet.

## Layout of the code

| Path | What's there |
|---|---|
| `data/` | DTOs, Retrofit API, `NetworkModule` (per-env cache), `SettingsStore` (DataStore preferences) |
| `ui/AttendanceViewModel.kt` | State + polling + API calls |
| `ui/AttendanceScreen.kt` | Header, search, alphabet sidebar, employee grid |
| `ui/components/` | `SignInDialog`, `SignOutDialog`, `SignaturePad`, `TimePicker` |
| `ui/I18n.kt` | EN + RO strings |
| `RestartScheduler.kt` | Pure function deciding the next kiosk restart time (unit-tested) |
