# Croissant for Windows

A native Windows desktop preview built with WPF and .NET 10. The self-contained executables include the runtime.

## Features

- Windows Core Audio session volume and mute controls, grouped by output device
- Master volume and mute for the selected output
- Windows Volume mixer shortcut for per-app output device preferences
- System tray icon with reopen and exit actions
- Timed keep-awake control, desktop screenshot save, and locally saved scratchpad
- Croissant icon and dark desktop interface

## Build

Install the .NET 10 SDK on Windows and run from this directory.

```powershell
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true
```

Use `win-arm64` for Windows on ARM. Cross-compilation is enabled in the project.

## Limitations

This is a Windows preview. It does not yet include every feature of the macOS application. Audio controls use Windows shared-mode sessions. Exclusive-mode audio may not expose session controls. Per-app output routing is selected in Windows Settings. The executable was cross-compiled on macOS and still needs testing on Windows hardware. No installer or publisher signature is included.
