# Croissant for macOS

Croissant is based on and inspired by Vorssaint. Full credit belongs to Vorssaint and its contributors for the original application and macOS toolkit. The original license and notices are included.

## Build

On macOS with the Xcode command-line tools installed, run:

```zsh
zsh build.zsh arm64
zsh build.zsh x86_64
```

The optional second argument selects an output directory. The app bundle is written to `build-output/<architecture>/Croissant.app` by default. The build uses the macOS 14 deployment target and the SDK selected by Xcode. Compiler compatibility can vary with the installed SDK and Swift version.

## Distribution

The build creates a development bundle. Distribution signing and notarization are not performed by this script. Hardware-dependent features and macOS permissions require testing on the target Mac. The upstream internal identifiers are retained for compatibility and attribution.

To package a bundle with the branded drag-to-Applications window, run `zsh package-dmg.zsh build-output/arm64/Croissant.app "Apple Silicon" /path/Croissant-Apple-Silicon.dmg`. Finder automation permission may be required.
