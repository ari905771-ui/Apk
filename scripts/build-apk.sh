#!/usr/bin/env bash
set -euo pipefail

# Build a real Android APK from the Vite production bundle and save it to public/web-aridop.apk
# Requirements: Node.js 20+, Java 21 (JDK), and Android SDK (ANDROID_HOME set).

if ! command -v java >/dev/null 2>&1; then
  echo "Error: Java (JDK 21) belum terpasang."
  exit 1
fi

if [ -z "${ANDROID_HOME:-}" ] && [ -z "${ANDROID_SDK_ROOT:-}" ]; then
  echo "Error: ANDROID_HOME / ANDROID_SDK_ROOT belum dikonfigurasi."
  exit 1
fi

echo "1) Membangun web app (Vite)..."
npm run build

echo "2) Menyiapkan Capacitor Android..."
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
if [ ! -d "android" ]; then
  npx cap add android
fi
npx cap sync android

echo "3) Mengompilasi APK Android (debug)..."
(cd android && chmod +x gradlew && ./gradlew assembleDebug)

echo "4) Menyalin APK ke public/web-aridop.apk..."
mkdir -p public
cp android/app/build/outputs/apk/debug/app-debug.apk public/web-aridop.apk
echo "Selesai: public/web-aridop.apk"
