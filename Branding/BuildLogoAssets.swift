import AppKit
import CoreGraphics

let source = URL(fileURLWithPath: CommandLine.arguments[1])
let out = URL(fileURLWithPath: CommandLine.arguments[2], isDirectory: true)
let image = NSImage(contentsOf: source)!
var rect = CGRect(origin: .zero, size: image.size)
let cg = image.cgImage(forProposedRect: &rect, context: nil, hints: nil)!
let w = cg.width, h = cg.height
let info = CGBitmapInfo.byteOrder32Big.union(CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue))
func context(_ width: Int, _ height: Int) -> CGContext {
    CGContext(data: nil, width: width, height: height, bitsPerComponent: 8,
              bytesPerRow: width * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: info.rawValue)!
}
let ctx = context(w,h)
ctx.draw(cg, in: CGRect(x:0,y:0,width:w,height:h))
let pixels = ctx.data!.assumingMemoryBound(to: UInt8.self)
var x0=w, y0=h, x1=0, y1=0
for y in 0..<h {
    for x in 0..<w {
        let i = (y*w+x)*4
        let level = max(Int(pixels[i]), max(Int(pixels[i+1]), Int(pixels[i+2])))
        if level > 48 {
            x0=min(x0,x); x1=max(x1,x); y0=min(y0,y); y1=max(y1,y)
        }
    }
}
guard x1 > x0, y1 > y0 else { fatalError("No visible logo found") }
let cw=x1-x0+1, ch=y1-y0+1
let markCtx=context(cw,ch)
let dest=markCtx.data!.assumingMemoryBound(to: UInt8.self)
for y in 0..<ch {
    for x in 0..<cw {
        let i=((y+y0)*w+x+x0)*4, j=(y*cw+x)*4
        let level=max(Int(pixels[i]),max(Int(pixels[i+1]),Int(pixels[i+2])))
        let a=UInt8(clamping: (level-24)*255/215)
        dest[j]=a; dest[j+1]=a; dest[j+2]=a; dest[j+3]=a
    }
}
let mark=markCtx.makeImage()!
func save(_ image: CGImage, _ name: String) throws {
    let rep=NSBitmapImageRep(cgImage:image)
    try rep.representation(using:.png,properties:[:])!.write(to:out.appendingPathComponent(name))
}
try save(mark,"Croissant-Mark.png")
func icon(_ size: Int) -> CGImage {
    let c=context(size,size), s=CGFloat(size)
    c.setFillColor(CGColor(gray:0.035,alpha:1))
    c.addPath(CGPath(roundedRect:CGRect(x:s*0.025,y:s*0.025,width:s*0.95,height:s*0.95),
                     cornerWidth:s*0.22,cornerHeight:s*0.22,transform:nil)); c.fillPath()
    let mw=s*0.80, mh=mw*CGFloat(ch)/CGFloat(cw)
    c.interpolationQuality = .high
    c.draw(mark, in:CGRect(x:(s-mw)/2,y:(s-mh)/2,width:mw,height:mh))
    return c.makeImage()!
}
try save(icon(1024),"Croissant-Icon.png")
for size in [256,128,64,48,32,16] { try save(icon(size),"icon-\(size).png") }
print("Logo assets created, mark \(cw)×\(ch)")
