#!/bin/bash
# Baut Teigzeit2.app in den Programmordner (Apple Silicon, Intel wenn die Toolchain es kann).
# Aufruf: ./build_app.sh [Zielordner]   (Standard: der Programmordner über "Quellcode")
set -euo pipefail
cd "$(dirname "$0")"
OUT="${1:-$(cd .. && pwd)}"
APP="$OUT/Teigzeit2.app"
BUILD="$(mktemp -d)"
VERSION="2.0"

echo "Kompiliere ..."
swiftc -O -target arm64-apple-macos12.0 main.swift -o "$BUILD/tz_arm64"
if swiftc -O -target x86_64-apple-macos12.0 main.swift -o "$BUILD/tz_x86" 2>/dev/null; then
  lipo -create "$BUILD/tz_arm64" "$BUILD/tz_x86" -output "$BUILD/Teigzeit"; echo "Universal (Apple Silicon + Intel)"
else
  cp "$BUILD/tz_arm64" "$BUILD/Teigzeit"; echo "Nur Apple Silicon"
fi


echo "Packe $APP ..."
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/ui"
cp "$BUILD/Teigzeit" "$APP/Contents/MacOS/Teigzeit"
cp Teigzeit.icns "$APP/Contents/Resources/"
cp ui/index.html ui/style.css ui/teig.js ui/back.js ui/planer.js ui/app.js "$APP/Contents/Resources/ui/"
mkdir -p "$OUT/Daten"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Teigzeit 2</string>
  <key>CFBundleDisplayName</key><string>Teigzeit 2</string>
  <key>CFBundleIdentifier</key><string>local.teigzeit2.app</string>
  <key>CFBundleExecutable</key><string>Teigzeit</string>
  <key>CFBundleIconFile</key><string>Teigzeit</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$VERSION</string>
  <key>CFBundleVersion</key><string>$VERSION</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.food-and-drink</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSHumanReadableCopyright</key><string>Gehzeit-Rechner für Pizzateig</string>
</dict></plist>
PLIST

codesign --force --deep -s - "$APP" 2>/dev/null || true
rm -rf "$BUILD"
echo "Fertig: $APP"
