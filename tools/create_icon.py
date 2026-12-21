from pathlib import Path
import struct
import zlib

SIZE = 256
pixels = bytearray(SIZE * SIZE * 4)


def put(x, y, color):
    if 0 <= x < SIZE and 0 <= y < SIZE:
        i = (y * SIZE + x) * 4
        pixels[i:i + 4] = bytes(color)


def inside_round_rect(x, y, inset=13, radius=48):
    x0, y0, x1, y1 = inset, inset, SIZE - inset, SIZE - inset
    cx = min(max(x, x0 + radius), x1 - radius)
    cy = min(max(y, y0 + radius), y1 - radius)
    return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2


for y in range(SIZE):
    for x in range(SIZE):
        if inside_round_rect(x, y):
            t = y / (SIZE - 1)
            put(x, y, (int(13 + 10*t), int(25 + 15*t), int(43 + 24*t), 255))


def polygon(points, color):
    min_x = max(0, min(p[0] for p in points))
    max_x = min(SIZE - 1, max(p[0] for p in points))
    min_y = max(0, min(p[1] for p in points))
    max_y = min(SIZE - 1, max(p[1] for p in points))
    for y in range(min_y, max_y + 1):
        for x in range(min_x, max_x + 1):
            c = False
            j = len(points) - 1
            for i in range(len(points)):
                xi, yi = points[i]
                xj, yj = points[j]
                if ((yi > y) != (yj > y)) and x < (xj - xi) * (y - yi) / ((yj - yi) or 1) + xi:
                    c = not c
                j = i
            if c:
                put(x, y, color)


def line(a, b, color, width=8):
    x0, y0 = a
    x1, y1 = b
    steps = max(abs(x1 - x0), abs(y1 - y0), 1)
    rad = width / 2
    for s in range(steps + 1):
        x = round(x0 + (x1 - x0) * s / steps)
        y = round(y0 + (y1 - y0) * s / steps)
        for yy in range(y - width, y + width + 1):
            for xx in range(x - width, x + width + 1):
                if (xx - x) ** 2 + (yy - y) ** 2 <= rad ** 2:
                    put(xx, yy, color)


top = [(128, 43), (202, 84), (128, 126), (54, 84)]
left = [(54, 84), (128, 126), (128, 211), (54, 169)]
right = [(202, 84), (128, 126), (128, 211), (202, 169)]
polygon(left, (35, 107, 220, 255))
polygon(right, (40, 190, 236, 255))
polygon(top, (92, 222, 255, 255))
edge = (222, 247, 255, 255)
for a, b in [((128,43),(202,84)),((202,84),(128,126)),((128,126),(54,84)),((54,84),(128,43)),((54,84),(54,169)),((54,169),(128,211)),((128,211),(202,169)),((202,169),(202,84)),((128,126),(128,211))]:
    line(a, b, edge, 6)
line((128,43),(128,126),(20,95,168,255),4)
line((54,84),(128,126),(20,95,168,255),4)
line((202,84),(128,126),(20,95,168,255),4)


def png_chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)


rows = b"".join(b"\x00" + bytes(pixels[y*SIZE*4:(y+1)*SIZE*4]) for y in range(SIZE))
png = b"\x89PNG\r\n\x1a\n" + png_chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 6, 0, 0, 0)) + png_chunk(b"IDAT", zlib.compress(rows, 9)) + png_chunk(b"IEND", b"")
ico = struct.pack("<HHH", 0, 1, 1) + struct.pack("<BBBBHHII", 0, 0, 0, 0, 1, 32, len(png), 22) + png
out = Path(__file__).resolve().parents[1] / "blockout" / "BLOCKOUT.ico"
out.write_bytes(ico)
print(out)
