# Gully Glory — Build to APK

## 1. Install prerequisites (one-time)
- Node.js (v18+): https://nodejs.org
- Android Studio (includes the Android SDK + Gradle): https://developer.android.com/studio

## 2. Install project dependencies
Open a terminal in this folder and run:
```
npm install
```

## 3. Build the web app
```
npm run build
```
This creates a `dist/` folder with the compiled game.

## 4. Add the Android platform
```
npx cap add android
npx cap sync
```
This generates an `android/` folder — a full Android Studio project wrapping your game.

## 5. Build the APK
Option A — command line (fastest, gives a debug APK you can install immediately):
```
cd android
./gradlew assembleDebug
```
Your APK will be at:
```
android/app/build/outputs/apk/debug/app-debug.apk
```
Copy that file to your phone (or `adb install app-debug.apk`) and install it — you may need to allow "install unknown apps" in your phone's settings.

Option B — Android Studio (needed if you want a signed release APK for wider distribution):
1. Open the `android` folder as a project in Android Studio.
2. Let it sync/index (first time takes a few minutes).
3. Build menu → Generate Signed Bundle / APK → APK.
4. Create a new keystore (or use an existing one) if you don't have one yet — save it somewhere safe, you'll need it for any future updates.
5. Choose "release", finish — Android Studio will output the signed APK.

## Notes
- A debug APK (Option A) works fine for testing on your own device or sharing with friends directly.
- A signed release APK (Option B) is what you'd need if you ever do submit to the Play Store, or want it to look "official" (no debug watermark).
- If you update the game code later, just repeat steps 3–5 (`npm run build`, `npx cap sync`, rebuild).

## Building the APK from your phone (no computer needed)

This project includes a GitHub Actions workflow that builds the APK in the cloud automatically.

1. Create a free account at github.com (if you don't have one).
2. Create a new repository (e.g. "gully-glory") — you can do this from the GitHub app or mobile browser.
3. Upload all the files from this project into that repository, keeping the folder structure (including the hidden `.github/workflows/build-apk.yml` file — on mobile you may need to create it manually: "Add file" → "Create new file", type the path `.github/workflows/build-apk.yml`, and paste its contents).
4. Once everything is pushed, go to the "Actions" tab in your repo. The build will start automatically (or tap "Run workflow" if it doesn't).
5. Wait a few minutes for the build to finish (green checkmark).
6. Open the completed run, scroll to "Artifacts", and download `gully-glory-apk` — that's a zip containing your `app-debug.apk`.
7. Unzip it on your phone and tap the APK to install (you may need to allow "install unknown apps" in Settings).
