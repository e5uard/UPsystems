#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
bundle="$PWD/build/UserPlace.app"
mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Resources"
cp mac/Info.plist "$bundle/Contents/"
cp mac/UserPlace.icns "$bundle/Contents/Resources/"
ditto web "$bundle/Contents/Resources/web"
xcrun clang -Os -fobjc-arc -fblocks -mmacosx-version-min=13.0 -framework Cocoa -framework WebKit -framework QuickLookThumbnailing -framework ImageIO mac/main.m -o "$bundle/Contents/MacOS/UserPlace"
codesign --force --sign - "$bundle"
codesign --verify --strict "$bundle"
printf 'Built %s\n' "$bundle"
