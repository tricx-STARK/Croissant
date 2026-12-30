#!/bin/zsh
set -euo pipefail
cd "${0:A:h}"
arch="${1:-arm64}"
[[ "$arch" == arm64 || "$arch" == x86_64 ]] || { print -u2 "Choose arm64 or x86_64"; exit 1; }
work="${2:-$PWD/build-output/$arch}"
work="${work:A}"
[[ ! -e "$work/Croissant.app" ]] || { print -u2 "Bundle already exists in $work"; exit 1; }
mkdir -p "$work"
sdk=/Library/Developer/CommandLineTools/SDKs/MacOSX26.sdk
[[ -d "$sdk" ]] || sdk="$(xcrun --sdk macosx --show-sdk-path)"
target="$arch-apple-macosx14.0"
compat=(-Xfrontend -interface-compiler-version -Xfrontend 6.3.2)
mkdir -p "$work/objects"
echo "Compiling native $arch components"
xcrun clang -O3 -std=c99 -target "$target" -isysroot "$sdk" -c Sources/RecorderGIFCodec/RecorderGIFCodec.c -o "$work/objects/codec.o"
xcrun clang -O3 -std=c99 -target "$target" -isysroot "$sdk" -c Sources/RecorderGIFCodec/vendor/cgif/cgif_raw.c -o "$work/objects/cgif.o"
mkdir -p "$work/objects/swift" "$work/tmp"
export TMPDIR="$work/tmp/"
python3 - "$work" <<'PYMAP'
import glob,json,sys
from pathlib import Path
w=Path(sys.argv[1])
files=sorted(glob.glob('Sources/Vorssaint/**/*.swift',recursive=True))
assert len(files)>700
(w/'outputs.json').write_text(json.dumps({f:{'object':str(w/'objects/swift'/f'{i:04d}.o')} for i,f in enumerate(files)}))
PYMAP
swiftc -c -O -module-name Croissant -enable-batch-mode -j 4 -target "$target" -sdk "$sdk" "${compat[@]}" \
  -I Sources/VMStatisticsCompat -I Sources/HIDEventSystem -I Sources/CoreAudioTapCompat -I Sources/RecorderGIFCodec \
  -output-file-map "$work/outputs.json" Sources/Vorssaint/**/*.swift
echo "Linking app"
swiftc -target "$target" -sdk "$sdk" "${compat[@]}" "$work"/objects/swift/*.o "$work/objects/codec.o" "$work/objects/cgif.o" -o "$work/Croissant"
echo "Compiling app components"
swiftc -O -parse-as-library -application-extension -emit-executable -target "$target" -sdk "$sdk" "${compat[@]}" \
  Sources/FinderNewFileExtension/FinderNewFileExtension.swift Sources/Vorssaint/Core/FinderNewFileSupport.swift Sources/Vorssaint/Core/FinderNewFileStrings.swift \
  -framework AppKit -framework FinderSync -Xlinker -e -Xlinker _NSExtensionMain -o "$work/VorssaintFinderNewFile"
swiftc -O -target "$target" -sdk "$sdk" "${compat[@]}" \
  Sources/Vorssaint/Services/FanControl/FanControlSupport.swift Sources/Vorssaint/Services/FanControl/FanControlXPC.swift \
  Sources/Vorssaint/Services/SystemMonitor/SMCClient.swift Sources/Vorssaint/Services/Metrics/TemperatureSensorSelector.swift \
  Sources/Vorssaint/Services/FanControl/FanControlHardware.swift Sources/FanControlHelper/main.swift -o "$work/fan-control"
swiftc -O -target "$target" -sdk "$sdk" "${compat[@]}" -emit-library -module-name VorssaintNowPlaying \
  Sources/NowPlayingAdapter/NowPlayingAdapter.swift Sources/NowPlayingAdapter/NowPlayingQueue.swift Sources/NowPlayingAdapter/NowPlayingSelection.swift \
  Sources/Vorssaint/Services/Notch/NotchPlaybackSource.swift Sources/Vorssaint/Services/Notch/NotchPlaybackCommand.swift -o "$work/libVorssaintNowPlaying.dylib"
echo "Assembling Croissant bundle"
app="$work/Croissant.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources" "$app/Frameworks" "$app/Library/LaunchServices" "$app/Library/LaunchDaemons" "$app/PlugIns/VorssaintFinderNewFile.appex/Contents/MacOS" "$app/PlugIns/VorssaintFinderNewFile.appex/Contents/Resources"
cp "$work/Croissant" "$app/MacOS/Croissant"
cp "$work/libVorssaintNowPlaying.dylib" "$app/Frameworks/"
cp "$work/fan-control" "$app/Library/LaunchServices/com.vorssaint.utils.fan-control"
cp Resources/com.vorssaint.utils.fan-control.plist "$app/Library/LaunchDaemons/"
cp Resources/Info.plist "$app/Info.plist"
cp "$work/VorssaintFinderNewFile" "$app/PlugIns/VorssaintFinderNewFile.appex/Contents/MacOS/"
cp Resources/FinderNewFileExtension/Info.plist "$app/PlugIns/VorssaintFinderNewFile.appex/Contents/Info.plist"
for locale in Resources/FinderNewFileExtension/*.lproj(N); do cp -R "$locale" "$app/PlugIns/VorssaintFinderNewFile.appex/Contents/Resources/"; done
for locale in Resources/*.lproj(N); do cp -R "$locale" "$app/Resources/"; done
cp -R Resources/FinderNewFileTemplates "$app/Resources/"
cp Resources/now-playing.pl Resources/agent-prices.json CHANGELOG.md "$app/Resources/"
cp Resources/Brand/PackageAssets/* "$app/Resources/"
cp -R Resources/Gifs Resources/Images "$app/Resources/"
cp Sources/RecorderGIFCodec/vendor/cgif/LICENSE "$app/Resources/cgif-LICENSE.txt"
printf 'APPL????' > "$app/PkgInfo"
echo "Bundle ready: $work/Croissant.app"
