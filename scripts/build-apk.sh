#!/usr/bin/env bash
set -euo pipefail

# Build an Android APK (Android 10 minSdk 29 up to Android 17+) from Vite dist -> public/web-aridop.apk
# Requirements: Node.js 22+, Java 21 (JDK), and Android SDK (ANDROID_HOME set).

if ! command -v java >/dev/null 2>&1; then
  echo "Error: Java (JDK 21) belum terpasang."
  exit 1
fi

if [ -z "${ANDROID_HOME:-}" ] && [ -z "${ANDROID_SDK_ROOT:-}" ]; then
  echo "Error: ANDROID_HOME / ANDROID_SDK_ROOT belum dikonfigurasi."
  exit 1
fi

echo "1) Verifikasi TypeScript & membangun web app (Vite)..."
npm run lint
npm run build

echo "2) Menyiapkan Capacitor 7 Android (Android 10 - 17+)..."
npm install --no-save @capacitor/core@^7.0.0 @capacitor/cli@^7.0.0 @capacitor/android@^7.0.0
rm -rf android
npx cap add android

node -e '
  const fs = require("fs");
  const path = require("path");
  const sdkRoot = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || "";
  const platformsDir = sdkRoot ? path.join(sdkRoot, "platforms") : "";
  let maxApi = 35;
  if (platformsDir && fs.existsSync(platformsDir)) {
    const nums = fs.readdirSync(platformsDir)
      .map((d) => /^android-(\d+)$/.exec(d))
      .filter(Boolean)
      .map((m) => Number(m[1]))
      .filter((n) => n >= 35 && n <= 38);
    if (nums.length > 0) maxApi = Math.max(...nums);
  }
  const varsPath = path.resolve("android/variables.gradle");
  let content = fs.readFileSync(varsPath, "utf8");
  content = content
    .replace(/minSdkVersion\s*=\s*\d+/g, "minSdkVersion = 29")
    .replace(/compileSdkVersion\s*=\s*\d+/g, "compileSdkVersion = " + maxApi)
    .replace(/targetSdkVersion\s*=\s*\d+/g, "targetSdkVersion = " + maxApi);
  fs.writeFileSync(varsPath, content);
  console.log("Android SDK:", { minSdkVersion: 29, compileSdkVersion: maxApi, targetSdkVersion: maxApi });
'

npx cap sync android

echo "3) Mengompilasi APK Android (debug)..."
(cd android && chmod +x gradlew && ./gradlew assembleDebug --no-daemon)

echo "4) Menyalin APK ke public/web-aridop.apk..."
mkdir -p public
cp android/app/build/outputs/apk/debug/app-debug.apk public/web-aridop.apk
test -s public/web-aridop.apk
echo "Selesai: public/web-aridop.apk"
