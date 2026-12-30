#!/bin/zsh
set -euo pipefail
cd "${0:A:h}"
[[ $# == 3 ]] || { print -u2 "Usage: ./package-dmg.zsh /path/Croissant.app 'Apple Silicon' /path/output.dmg"; exit 1; }
app="${1:A}"
platform="$2"
output="${3:A}"
[[ -d "$app/Contents" && ! -e "$output" ]] || { print -u2 "Missing app or output already exists"; exit 1; }
work="$(mktemp -d /private/tmp/croissant-dmg.XXXXXX)"
mounted=0
cleanup() {
  if (( mounted )); then hdiutil detach "$work/mount" -quiet || true; fi
  rm -rf "$work"
}
trap cleanup EXIT
sdk=/Library/Developer/CommandLineTools/SDKs/MacOSX26.sdk
[[ -d "$sdk" ]] || sdk="$(xcrun --sdk macosx --show-sdk-path)"
mkdir -p "$work/stage/.background" "$work/mount" "$work/cache" "${output:h}"
ditto "$app" "$work/stage/Croissant.app"
ln -s /Applications "$work/stage/Applications"
for scale in 1 2; do
  xcrun swift -sdk "$sdk" -Xfrontend -interface-compiler-version -Xfrontend 6.3.2 \
    -module-cache-path "$work/cache" Tools/MakePlayfulDMGBackground.swift "$work/background-$scale.png" "$platform" "$scale"
done
tiffutil -cathidpicheck "$work/background-1.png" "$work/background-2.png" -out "$work/stage/.background/background.tiff" >/dev/null
hdiutil create -volname Croissant -srcfolder "$work/stage" -format UDRW "$work/writable.dmg" -quiet
hdiutil attach "$work/writable.dmg" -mountpoint "$work/mount" -nobrowse -quiet
mounted=1
osascript - "$work/mount" <<'APPLESCRIPT'
on run argv
  set mountPath to item 1 of argv
  tell application "Finder"
    set diskFolder to (POSIX file mountPath) as alias
    open diskFolder
    set w to container window of diskFolder
    set current view of w to icon view
    set toolbar visible of w to false
    set statusbar visible of w to false
    set bounds of w to {100, 100, 820, 570}
    set opts to icon view options of w
    set arrangement of opts to not arranged
    set icon size of opts to 112
    set text size of opts to 13
    set background picture of opts to ((POSIX file (mountPath & "/.background/background.tiff")) as alias)
    set position of item "Croissant.app" of diskFolder to {184, 218}
    set position of item "Applications" of diskFolder to {536, 218}
    update diskFolder without registering applications
    delay 2
    close w
  end tell
end run
APPLESCRIPT
sync
hdiutil detach "$work/mount" -quiet
mounted=0
hdiutil convert "$work/writable.dmg" -format UDZO -imagekey zlib-level=9 -o "$work/final.dmg" -quiet
hdiutil verify "$work/final.dmg" -quiet
cp "$work/final.dmg" "$output"
print "Created $output"
