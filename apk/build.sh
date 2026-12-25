#!/bin/bash
# Build and sign the Android app. usage: apk/build.sh [output folder]
# Needs: internet to dl.google.com, Java 21, Node 24. Installs the Android SDK in $ANDROID_HOME when it is missing.
# The signing key lives outside this public repository: a folder with metrix.jks and metrix.pass, METRIX_SIGNING.
# Every update must be signed with the same key, or the phone refuses it. Never make a new one.
set -euo pipefail
cd "$(dirname "$0")"
OUT="${1:-$PWD}"
SIGN="${METRIX_SIGNING:-/mnt/project-files/signing}"
[ -f "$SIGN/metrix.jks" ] || { echo "no signing key in $SIGN"; exit 1; }
[ -d /opt/node24/bin ] && export PATH="/opt/node24/bin:$PATH"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
SM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
if [ ! -x "$SM" ]; then
  mkdir -p "$ANDROID_HOME/cmdline-tools"; T=$(mktemp -d)
  curl -fsSL -o "$T/t.zip" https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip
  unzip -q "$T/t.zip" -d "$T"; mv "$T/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"; rm -rf "$T"
fi
(set +o pipefail; yes | "$SM" --licenses >/dev/null)
npm ci --silent
npx cap sync android
export METRIX_KEYSTORE="$SIGN/metrix.jks" METRIX_KEYSTORE_PASS="$(cat "$SIGN/metrix.pass")"
(cd android && ./gradlew -I ../central.init.gradle --console=plain -q :app:assembleRelease)
V=$(grep -oP 'versionName = "\K[^"]+' android/app/build.gradle)
mkdir -p "$OUT"; cp android/app/build/outputs/apk/release/app-release.apk "$OUT/MetriX-$V.apk"
echo "built $OUT/MetriX-$V.apk"
