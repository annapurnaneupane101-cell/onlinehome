#!/bin/bash
# Builds JobSewa .aab locally on THIS PC (100% free, 0 Expo cloud build quota).
# Output: playstore-assets/jobsewa/JobSewa.aab
set -euo pipefail

export JAVA_HOME="$HOME/jdk17"
export ANDROID_HOME="$HOME/Android/Sdk"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"
export EAS_BUILD_NO_EXPO_GO_WARNING=true
export TMPDIR="$HOME/eas-tmp"
export EAS_LOCAL_BUILD_WORKINGDIR="$HOME/eas-work"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
OUTPUT_AAB="$PROJECT_ROOT/playstore-assets/jobsewa/JobSewa.aab"

cleanup() {
  rm -rf "$EAS_LOCAL_BUILD_WORKINGDIR" "$TMPDIR"
}
trap cleanup EXIT

mkdir -p "$TMPDIR" "$EAS_LOCAL_BUILD_WORKINGDIR" "$PROJECT_ROOT/playstore-assets/jobsewa"
rm -rf "$EAS_LOCAL_BUILD_WORKINGDIR"/*

cd "$PROJECT_ROOT/apps/mobile-jobsewa"
npx eas-cli build \
  --platform android \
  --profile production \
  --local \
  --non-interactive \
  --output "$OUTPUT_AAB"

echo
echo "DONE: $OUTPUT_AAB"
ls -lh "$OUTPUT_AAB"
