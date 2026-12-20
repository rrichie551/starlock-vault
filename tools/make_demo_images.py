"""Draws the sample photos used in the web preview and store screenshots. Nothing here is a real document."""
import math, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = sys.argv[1]
W = H = 720
random.seed(7)

def font(size, bold=False):
    for p in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            pass
    return ImageFont.load_default()

def grad(c1, c2, w=W, h=H):
    im = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / (h - 1)
        d.line([(0, y), (w, y)], fill=tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)))
    return im

def sunset():
    im = grad((255, 140, 90), (120, 60, 160))
    d = ImageDraw.Draw(im)
    d.ellipse([250, 330, 470, 550], fill=(255, 220, 140))
    d.rectangle([0, 470, W, H], fill=(40, 60, 120))
    for i in range(14):
        y = 480 + i * 17
        d.line([(120 + i * 8, y), (600 - i * 8, y)], fill=(255, 200, 150), width=3)
    return im

def mountains():
    im = grad((150, 200, 255), (230, 240, 255))
    d = ImageDraw.Draw(im)
    d.polygon([(0, 560), (200, 260), (360, 520), (520, 220), (720, 540), (720, 720), (0, 720)], fill=(70, 90, 130))
    d.polygon([(200, 260), (240, 320), (170, 310)], fill=(250, 250, 255))
    d.polygon([(520, 220), (570, 300), (480, 290)], fill=(250, 250, 255))
    d.rectangle([0, 600, W, H], fill=(60, 120, 90))
    return im

def city():
    im = grad((10, 15, 40), (60, 40, 110))
    d = ImageDraw.Draw(im)
    x = 0
    while x < W:
        w = random.randint(50, 110); h = random.randint(180, 480)
        d.rectangle([x, H - h, x + w, H], fill=(25, 30, 60))
        for wy in range(H - h + 15, H - 10, 26):
            for wx in range(x + 8, x + w - 10, 18):
                if random.random() < 0.45:
                    d.rectangle([wx, wy, wx + 8, wy + 12], fill=(255, 210, 120))
        x += w + 6
    d.ellipse([560, 70, 640, 150], fill=(250, 245, 220))
    return im

def flowers():
    im = grad((255, 230, 240), (250, 190, 210))
    d = ImageDraw.Draw(im)
    for _ in range(18):
        cx, cy, r = random.randint(40, 680), random.randint(40, 680), random.randint(30, 70)
        col = random.choice([(240, 90, 130), (255, 170, 60), (180, 110, 230), (255, 255, 255)])
        for k in range(6):
            a = k * math.pi / 3
            d.ellipse([cx + math.cos(a) * r * 0.6 - r * 0.5, cy + math.sin(a) * r * 0.6 - r * 0.5, cx + math.cos(a) * r * 0.6 + r * 0.5, cy + math.sin(a) * r * 0.6 + r * 0.5], fill=col)
        d.ellipse([cx - r * 0.3, cy - r * 0.3, cx + r * 0.3, cy + r * 0.3], fill=(255, 220, 80))
    return im.filter(ImageFilter.GaussianBlur(0.6))

def card(title, lines, c1, c2):
    im = grad((40, 44, 60), (20, 22, 30))
    d = ImageDraw.Draw(im)
    cw, ch = 620, 400
    x0, y0 = (W - cw) // 2, (H - ch) // 2
    c = grad(c1, c2, cw, ch)
    mask = Image.new("L", (cw, ch), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, cw, ch], 28, fill=255)
    im.paste(c, (x0, y0), mask)
    d.text((x0 + 36, y0 + 30), title, font=font(34, True), fill=(255, 255, 255))
    d.rounded_rectangle([x0 + 36, y0 + 100, x0 + 196, y0 + 300], 16, fill=(255, 255, 255, 60), outline=(255, 255, 255), width=3)
    d.ellipse([x0 + 76, y0 + 130, x0 + 156, y0 + 210], fill=(255, 255, 255))
    d.pieslice([x0 + 56, y0 + 215, x0 + 176, y0 + 335], 180, 360, fill=(255, 255, 255))
    for i, ln in enumerate(lines):
        d.text((x0 + 226, y0 + 110 + i * 44), ln, font=font(26), fill=(255, 255, 255))
    d.text((x0 + 36, y0 + ch - 52), "SAMPLE  ·  NOT A REAL DOCUMENT", font=font(20, True), fill=(255, 255, 255))
    return im

def seed():
    im = grad((245, 240, 225), (230, 222, 200))
    d = ImageDraw.Draw(im)
    d.text((60, 60), "Recovery words (sample)", font=font(36, True), fill=(60, 50, 40))
    words = ["orbit", "lemon", "canvas", "tiger", "maple", "quiet", "harbor", "velvet", "echo", "summit", "pixel", "garden"]
    for i, wd in enumerate(words):
        col, row = i % 2, i // 2
        d.text((80 + col * 320, 150 + row * 80), f"{i + 1:>2}. {wd}", font=font(34), fill=(70, 60, 50))
    return im

def pet():
    im = grad((200, 230, 210), (150, 200, 170))
    d = ImageDraw.Draw(im)
    d.ellipse([200, 260, 520, 620], fill=(240, 170, 80))
    d.ellipse([240, 150, 480, 380], fill=(240, 170, 80))
    d.polygon([(260, 200), (290, 90), (340, 180)], fill=(240, 170, 80))
    d.polygon([(380, 180), (430, 90), (460, 200)], fill=(240, 170, 80))
    d.ellipse([300, 240, 330, 270], fill=(40, 40, 40)); d.ellipse([390, 240, 420, 270], fill=(40, 40, 40))
    d.polygon([(350, 290), (370, 290), (360, 305)], fill=(200, 90, 90))
    return im

def beach():
    im = grad((120, 210, 255), (200, 240, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 380, W, 520], fill=(40, 150, 200))
    d.rectangle([0, 520, W, H], fill=(245, 220, 170))
    d.line([(520, 720), (560, 330)], fill=(120, 80, 40), width=14)
    for a in range(0, 360, 60):
        r = math.radians(a)
        d.line([(560, 330), (560 + math.cos(r) * 130, 330 + math.sin(r) * 60)], fill=(40, 140, 60), width=16)
    return im

items = {
    "sunset": sunset(), "mountains": mountains(), "city": city(), "flowers": flowers(),
    "id": card("ID CARD", ["Name: Alex Sample", "No: 000-SAMPLE", "Exp: 01/2031"], (60, 110, 220), (120, 70, 200)),
    "passport": card("TRAVEL DOC", ["Holder: J. Sample", "Ref: XX0000000", "Issued: 2024"], (30, 120, 110), (20, 70, 90)),
    "seed": seed(), "pet": pet(), "beach": beach(),
}
for name, im in items.items():
    im.save(f"{OUT}/{name}.jpg", quality=86)
print("wrote", len(items))
