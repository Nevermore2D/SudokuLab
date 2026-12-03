# Sudoku Lab — Android

Offline Android application built from the current **Sudoku Lab v4** web engine.
Kotlin/Android host + HTML/CSS/JavaScript puzzle engine bundled within the APK.

## Included

- 12 puzzle modes, including classic, diagonal, killer, parity, disjoint groups and hexagonal septoku
- 6 difficulty labels, generator validating uniqueness, check against solution
- Multi-step logical hints (elimination only for existing pencil marks), pencil notes, automatic candidate cleanup, undo/redo
- 3 save-state beacons per puzzle and per-mode progress
- Local saves through WebView `localStorage` (not shared with Chrome's previous HTML files)
- Android document picker for JSON backups and restores
- Offline assets, no `INTERNET` permission, no trackers or ads
- A GitHub Actions job that builds a **debug** APK and uploads it as an artifact

## How to build (Android Studio)

1. Install Android Studio, **Android SDK Platform 36**, SDK Build Tools 35.0.0 and JDK 17.
2. Open the **SudokuLabAndroid** directory as a project.
3. Configure the installed Gradle 8.13 as needed. This source snapshot does not contain
   `gradle-wrapper.jar` or executable wrapper scripts, because they could not be fetched in
   the source-generation environment. If you have `gradle` installed, run:

   ```bash
   gradle wrapper --gradle-version 8.13 --distribution-type bin
   ./gradlew :app:assembleDebug
   ```

4. The APK will be in `app/build/outputs/apk/debug/app-debug.apk`.
5. You can also push the repository to GitHub: the workflow builds automatically and
   exposes the APK under **Actions → Build debug APK → Artifacts**.

**Important:** this code has not been compiled with the Android SDK in the generation
runtime. An Android Studio sync + device smoke test are required before calling this a
verified release.

## Publishing to GitHub

```bash
cd SudokuLabAndroid
git init
git add .
git commit -m "Initial Android Sudoku Lab app"
git branch -M main
gh repo create sudoku-lab-android --public --source=. --remote=origin --push
```

The `gh repo create` command requires [GitHub CLI](https://cli.github.com/) authentication
(`gh auth login`). Alternatively, create a repository in GitHub and push it using Git.
This package is not itself uploaded to GitHub.

## File layout

```text
app/src/main/assets/index.html            Game engine and UI, derived from v4
app/src/main/java/org/sudokulab/app/      Android host, file picker, local assets
.github/workflows/android.yml             Build debug APK in GitHub Actions
```

## Android vs. HTML saved progress

The installed app and Chrome use **separate localStorage profiles**. To migrate your
existing progress and beacons:

1. Open Sudoku Lab v4 in Chrome, then **Export progress** as JSON.
2. In the Android application use **Import progress** and choose that JSON file.

Likewise, export a JSON backup before uninstalling the app or clearing its storage.
Android local storage is retained on ordinary app updates that keep the same app ID
and signing key; uninstall/reinstall may delete data.

## Security / release checklist

- No network permission. Bundled page is served by `WebViewAssetLoader` at a restricted
  appassets origin. External navigation and external requests are blocked.
- Browser file-scheme access is disabled. Imports use the system picker.
- Check import/export behavior on the target device and test migration from v4.
- Configure a unique application ID and signing key before publishing an APK or AAB.
- Replace GitHub **debug** build with a signed **release** workflow when ready.
- The puzzle engine is still the existing web implementation. A fully native Jetpack
  Compose interface and a separately packaged Kotlin solver would be a later rewrite.
- No license is included. Select one before inviting external contributors.
