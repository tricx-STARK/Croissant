# Croissant branding

Croissant-Source.png is the supplied artwork. The generated mark and app icons derive from it.

To regenerate the assets on macOS, run from the project root

```sh
swift Branding/BuildLogoAssets.swift Branding/Croissant-Source.png Branding
python3 Branding/BuildWindowsIcon.py
cp Branding/Croissant-Icon.png vorssaint-utils-main/Resources/Brand/AppIcon-Default.png
cp Branding/Croissant-Mark.png vorssaint-utils-main/Resources/Brand/logo.png
```

The Mac build uses the exported icon master. The original bundle identifiers, upstream links, and copyright notices are retained for compatibility and attribution.
