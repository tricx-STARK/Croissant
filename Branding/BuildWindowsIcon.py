"""Build the Windows icon and in-app logo from the generated Croissant assets."""
from pathlib import Path
import shutil
import struct

root = Path(__file__).resolve().parent
windows = root.parent / "Croissant-Windows"
entries = [(n, (root / f"icon-{n}.png").read_bytes()) for n in (16, 32, 48, 64, 128, 256)]
offset = 6 + 16 * len(entries)
header = struct.pack("<HHH", 0, 1, len(entries))
payload = bytearray()
for size, data in entries:
    header += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(data), offset)
    payload.extend(data)
    offset += len(data)
(windows / "Croissant.ico").write_bytes(header + payload)
shutil.copyfile(root / "Croissant-Icon.png", windows / "Croissant-Logo.png")
