"""从原始品牌展示板导出网页使用的品牌资产。

原则：
- 只做裁切、等比缩放与同底色留白，不描摹、不重画、不拉伸、不调色、不去背景。
- 两份原始 PNG 保存在 brand-originals/，本脚本只读取它们，不会覆盖原图。
- 依赖：Pillow。运行：python scripts/export-brand-assets.py（在项目根目录）。
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ORIGINALS = ROOT / "brand-originals"
BOARD = ORIGINALS / "素屿暖焙品牌视觉展示板.png"
OUT_BRAND = ROOT / "src" / "assets" / "brand"
OUT_PUBLIC = ROOT / "public"
LOGO_BG = (253, 243, 230)  # 原图奶油底色 #FDF3E6

OUT_BRAND.mkdir(parents=True, exist_ok=True)
OUT_PUBLIC.mkdir(parents=True, exist_ok=True)

board = Image.open(BOARD).convert("RGB")
assert board.size == (1254, 1254), f"Unexpected board size: {board.size}"

# 1) 完整主标志：顶部主图形 + 字标 + 英文辅助文字 + slogan（原像素裁切）
primary = board.crop((166, 8, 1094, 682))
primary.save(OUT_BRAND / "logo-primary.png", optimize=True)

# 2) 独立主图形：太阳、麦田山丘、小屋、发芽植物与飞鸟（用于页头、页脚与 favicon 来源）
mark = board.crop((326, 14, 952, 367))
mark.save(OUT_BRAND / "logo-mark.png", optimize=True)

# 3) 方形应用图标：左下角完整圆角图标（保留原图奶油底色与原始比例）
app_icon = board.crop((78, 746, 472, 1130))
app_icon.save(OUT_BRAND / "app-icon.png", optimize=True)

# 4) 方形品牌图标：把独立主图形等比放入奶油底正方形，仅同底色留白
def square_icon(size: int) -> Image.Image:
    pad = round(size * 0.08)
    max_w = size - pad * 2
    ratio = max_w / mark.width
    resized = mark.resize((max_w, round(mark.height * ratio)), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (size, size), LOGO_BG)
    canvas.paste(resized, ((size - resized.width) // 2, (size - resized.height) // 2))
    return canvas

icon_512 = square_icon(512)
icon_512.save(OUT_BRAND / "logo-square.png", optimize=True)
square_icon(180).save(OUT_PUBLIC / "apple-touch-icon.png", optimize=True)
square_icon(64).save(OUT_PUBLIC / "favicon-64.png", optimize=True)
square_icon(32).save(OUT_PUBLIC / "favicon-32.png", optimize=True)
square_icon(256).save(
    OUT_PUBLIC / "favicon.ico",
    format="ICO",
    sizes=[(16, 16), (32, 32), (48, 48), (64, 64)],
)

# 5) 分享封面：原主标志等比居中放在奶油底上
cover = Image.new("RGB", (1200, 630), LOGO_BG)
logo_w = 760
logo_r = primary.resize((logo_w, round(primary.height * logo_w / primary.width)), Image.Resampling.LANCZOS)
cover.paste(logo_r, ((1200 - logo_r.width) // 2, (630 - logo_r.height) // 2))
cover.save(OUT_PUBLIC / "og-cover.png", optimize=True)

print("Exported brand assets:")
for p in sorted(list(OUT_BRAND.glob("*.png")) + [OUT_PUBLIC / n for n in (
    "favicon.ico", "favicon-32.png", "favicon-64.png", "apple-touch-icon.png", "og-cover.png"
)]):
    with Image.open(p) as im:
        print(f"  {p.relative_to(ROOT)}  {im.size[0]}x{im.size[1]}  {im.mode}")
