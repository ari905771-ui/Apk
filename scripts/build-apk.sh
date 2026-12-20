#!/usr/bin/env bash
set -euo pipefail

# Build a real Android APK from the Vite production bundle and save it to public/web-aridop.apk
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

echo "2) Menyiapkan Capacitor 7 Android..."
npm install --no-save @capacitor/core@^7.0.0 @capacitor/cli@^7.0.0 @capacitor/android@^7.0.0
rm -rf android
npx cap add android
npx cap sync android

echo "3) Mengompilasi APK Android (debug)..."
(cd android && chmod +x gradlew && ./gradlew assembleDebug --no-daemon)

echo "4) Menyalin APK ke public/web-aridop.apk..."
mkdir -p public
cp android/app/build/outputs/apk/debug/app-debug.apk public/web-aridop.apk
test -s public/web-aridop.apk
echo "Selesai: public/web-aridop.apk"
