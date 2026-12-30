// SPDX-License-Identifier: GPL-3.0-or-later
import AppKit

// Render at 1× or 2× for the Finder installer window.
let width: CGFloat = 720
let height: CGFloat = 440
let scale = CommandLine.arguments.count > 3 ? CGFloat(Double(CommandLine.arguments[3]) ?? 1) : 1
let platform = CommandLine.arguments.count > 2 ? CommandLine.arguments[2] : "Apple Silicon"
let output = CommandLine.arguments[1]
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(width * scale),
    pixelsHigh: Int(height * scale), bitsPerSample: 8, samplesPerPixel: 4,
    hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
    bytesPerRow: 0, bitsPerPixel: 0)!
let ctx = NSGraphicsContext(bitmapImageRep: rep)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = ctx
ctx.cgContext.scaleBy(x: scale, y: scale)

func ink(_ hex: UInt32, _ alpha: CGFloat = 1) -> NSColor {
    NSColor(calibratedRed: CGFloat((hex >> 16) & 255) / 255,
            green: CGFloat((hex >> 8) & 255) / 255,
            blue: CGFloat(hex & 255) / 255, alpha: alpha)
}
func text(_ value: String, at x: CGFloat, y: CGFloat, size: CGFloat,
          weight: NSFont.Weight, color: NSColor) {
    let attrs: [NSAttributedString.Key: Any] = [
        .font: NSFont.systemFont(ofSize: size, weight: weight), .foregroundColor: color
    ]
    let bounds = value.size(withAttributes: attrs)
    value.draw(at: NSPoint(x: x - bounds.width / 2, y: y), withAttributes: attrs)
}
func stroke(_ points: [NSPoint], color: NSColor, width: CGFloat) {
    guard let first = points.first else { return }
    let path = NSBezierPath()
    path.move(to: first)
    for point in points.dropFirst() { path.line(to: point) }
    path.lineWidth = width
    path.lineCapStyle = .round
    path.lineJoinStyle = .round
    color.setStroke()
    path.stroke()
}
func ring(_ x: CGFloat, _ y: CGFloat, radius: CGFloat, color: NSColor, line: CGFloat) {
    let path = NSBezierPath(ovalIn: NSRect(x: x-radius, y: y-radius, width: radius*2, height: radius*2))
    path.lineWidth = line
    color.setStroke()
    path.stroke()
}
let canvas = NSRect(x: 0, y: 0, width: width, height: height)
NSGradient(colors: [ink(0x11121A), ink(0x26223A), ink(0x141722)])!.draw(in: canvas, angle: -25)
NSGradient(starting: ink(0x8669D9, 0.22), ending: ink(0x8669D9, 0))!
    .draw(fromCenter: NSPoint(x: 360, y: 235), radius: 0,
          toCenter: NSPoint(x: 360, y: 235), radius: 295, options: [])
// Small, quiet stars around the edge leave room for the Finder icons.
for (x, y, r) in [(CGFloat(36),CGFloat(314),CGFloat(3)), (676,319,3),
                    (54,105,2), (659,100,2), (92,363,2), (620,368,2)] {
    stroke([NSPoint(x:x-r,y:y),NSPoint(x:x+r,y:y)], color: ink(0xB6A7F3,0.7), width: 1.1)
    stroke([NSPoint(x:x,y:y-r),NSPoint(x:x,y:y+r)], color: ink(0xB6A7F3,0.7), width: 1.1)
}
// The icon centers match the Finder positions (184,218) and (536,218).
for (x, color) in [(CGFloat(184), ink(0xAA93F5)), (CGFloat(536), ink(0x79D9D1))] {
    ring(x, 222, radius: 79, color: color.withAlphaComponent(0.24), line: 1)
    ring(x, 222, radius: 85, color: color.withAlphaComponent(0.10), line: 1)
}
for x in stride(from: CGFloat(308), through: 334, by: 9) {
    ink(0xA996EF, 0.7).setFill()
    NSBezierPath(ovalIn: NSRect(x:x,y:220,width:3,height:3)).fill()
}
stroke([NSPoint(x:342,y:222),NSPoint(x:391,y:222)], color: ink(0xBBAAFB), width: 2.5)
stroke([NSPoint(x:381,y:231),NSPoint(x:392,y:222),NSPoint(x:381,y:213)],
       color: ink(0xBBAAFB), width: 2.5)
text("Install Croissant", at: 360, y: 366, size: 32, weight: .bold, color: .white)
text("macOS  ·  \(platform)", at: 360, y: 341, size: 14, weight: .medium, color: ink(0xC4B9E9))
if let mark = NSImage(contentsOfFile: "Resources/Brand/logo.png") {
    mark.draw(in: NSRect(x: 34, y: 387, width: 62, height: 25),
              from: .zero, operation: .sourceOver, fraction: 0.95)
}
text("🥐", at: 674, y: 386, size: 25, weight: .regular, color: .white)
text("Drag Croissant to Applications", at: 360, y: 45, size: 19, weight: .semibold, color: .white)
text("Then open Croissant from your Applications folder.", at: 360, y: 22,
     size: 13, weight: .regular, color: ink(0xBEB9D1))
NSGraphicsContext.restoreGraphicsState()
let data = rep.representation(using: .png, properties: [:])!
try data.write(to: URL(fileURLWithPath: output))
