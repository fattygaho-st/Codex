#!/usr/bin/env python3
from __future__ import annotations

import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont


ROOT = Path("/Users/admin/Downloads/Codex")
REFERENCE_IMAGE = Path("/Users/admin/Downloads/161f77ec-ecf8-c062-c457-c64a667aafae-1456-720.png")
OUTPUT_DIR = ROOT / "generated-planets"
WIDTH = 2048
HEIGHT = 1024


VARIANTS = [
    {
        "slug": "golden-aurora",
        "title": "Golden Aurora",
        "band_freq": 4.6,
        "swirl_freq": 3.1,
        "swirl_strength": 0.84,
        "cloud_strength": 0.74,
        "storm_count": 5,
        "sparkle_strength": 0.035,
        "contrast": 1.18,
        "deepen": 0.12,
        "highlight": (0.78, 0.69, 0.33),
        "accent": (255, 214, 111),
    },
    {
        "slug": "amber-storm",
        "title": "Amber Storm",
        "band_freq": 5.4,
        "swirl_freq": 4.2,
        "swirl_strength": 1.02,
        "cloud_strength": 0.88,
        "storm_count": 8,
        "sparkle_strength": 0.022,
        "contrast": 1.3,
        "deepen": 0.2,
        "highlight": (0.55, 0.55, 0.46),
        "accent": (255, 181, 73),
    },
    {
        "slug": "solar-tide",
        "title": "Solar Tide",
        "band_freq": 3.8,
        "swirl_freq": 2.7,
        "swirl_strength": 0.68,
        "cloud_strength": 0.63,
        "storm_count": 4,
        "sparkle_strength": 0.048,
        "contrast": 1.08,
        "deepen": 0.08,
        "highlight": (0.65, 0.72, 0.25),
        "accent": (255, 236, 166),
    },
    {
        "slug": "ivory-flare",
        "title": "Ivory Flare",
        "band_freq": 4.1,
        "swirl_freq": 3.6,
        "swirl_strength": 0.9,
        "cloud_strength": 0.81,
        "storm_count": 6,
        "sparkle_strength": 0.03,
        "contrast": 1.14,
        "deepen": 0.06,
        "highlight": (0.44, 0.62, 0.24),
        "accent": (255, 246, 208),
    },
    {
        "slug": "royal-sun",
        "title": "Royal Sun",
        "band_freq": 4.9,
        "swirl_freq": 3.9,
        "swirl_strength": 0.95,
        "cloud_strength": 0.76,
        "storm_count": 6,
        "sparkle_strength": 0.028,
        "contrast": 1.22,
        "deepen": 0.16,
        "highlight": (0.58, 0.61, 0.41),
        "accent": (255, 202, 98),
        "cool_mix": (140, 165, 230),
        "cool_mix_strength": 0.12,
    },
]


def smoothstep(edge0: float, edge1: float, value: np.ndarray) -> np.ndarray:
    t = np.clip((value - edge0) / max(edge1 - edge0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def palette_from_reference(path: Path) -> list[np.ndarray]:
    image = Image.open(path).convert("RGB")
    quantized = image.resize((240, 120), Image.Resampling.LANCZOS).quantize(colors=7, method=Image.Quantize.MEDIANCUT)
    palette = np.array(quantized.getpalette(), dtype=np.uint8).reshape(-1, 3)
    counts = sorted(quantized.getcolors() or [], reverse=True)
    swatches = []
    for count, index in counts:
      if index >= len(palette):
        continue
      color = palette[index].astype(np.float32)
      if color.mean() < 14:
        continue
      swatches.append((count, color))
    swatches.sort(key=lambda item: item[1].mean())
    colors = [color for _, color in swatches[:5]]
    if len(colors) < 5:
      colors = [
          np.array((15, 18, 28), dtype=np.float32),
          np.array((78, 52, 18), dtype=np.float32),
          np.array((152, 102, 22), dtype=np.float32),
          np.array((228, 173, 43), dtype=np.float32),
          np.array((255, 242, 178), dtype=np.float32),
      ]
    return colors


def remap_palette(base_palette: list[np.ndarray], config: dict) -> np.ndarray:
    colors = [color.copy() for color in base_palette]
    accent = np.array(config["accent"], dtype=np.float32)
    highlight = np.array(config["highlight"], dtype=np.float32)

    colors[0] *= 1.0 - config["deepen"]
    for index in range(1, len(colors)):
        blend = 0.22 + index * 0.08
        colors[index] = colors[index] * (1.0 - blend) + accent * blend
    colors[-1] = colors[-1] * (1.0 - highlight[0]) + accent * highlight[0]
    colors[-2] = colors[-2] * (1.0 - highlight[1]) + np.clip(accent * 1.08, 0, 255) * highlight[1]
    colors[1] = colors[1] * (1.0 - highlight[2]) + np.array((42, 24, 11), dtype=np.float32) * highlight[2]

    if "cool_mix" in config:
        cool = np.array(config["cool_mix"], dtype=np.float32)
        strength = config.get("cool_mix_strength", 0.1)
        colors[0] = colors[0] * (1.0 - strength) + cool * strength
        colors[2] = colors[2] * (1.0 - strength * 0.75) + cool * strength * 0.75

    colors[0] = np.clip(colors[0] * 0.72, 0, 255)
    colors[-1] = np.clip(colors[-1] * 1.05 + 8, 0, 255)
    return np.stack(colors, axis=0)


def periodic_field(width: int, height: int, seed: int, x_scale: float = 1.0, y_scale: float = 1.0) -> np.ndarray:
    rng = random.Random(seed)
    x = np.linspace(0.0, math.tau, width, endpoint=False, dtype=np.float32)[None, :]
    y = np.linspace(-1.0, 1.0, height, dtype=np.float32)[:, None]
    field = np.zeros((height, width), dtype=np.float32)
    amplitude = 1.0
    total = 0.0
    for octave in range(5):
        fx = (1.6 + octave * 1.33) * x_scale
        fy = (0.9 + octave * 0.72) * y_scale
        phase_x = rng.random() * math.tau
        phase_y = rng.random() * math.tau
        angle = rng.uniform(0.35, 2.4)
        field += amplitude * np.sin(x * fx + y * fy * angle + phase_x)
        field += amplitude * 0.65 * np.cos(x * (fx * 0.63 + 0.5) - y * fy * (angle + 0.6) + phase_y)
        total += amplitude * 1.65
        amplitude *= 0.55
    return field / total


def add_storms(field: np.ndarray, seed: int, count: int) -> np.ndarray:
    rng = random.Random(seed)
    height, width = field.shape
    x = np.linspace(0.0, 1.0, width, endpoint=False, dtype=np.float32)[None, :]
    y = np.linspace(-1.0, 1.0, height, dtype=np.float32)[:, None]
    result = field.copy()
    for _ in range(count):
        cx = rng.random()
        cy = rng.uniform(-0.7, 0.7)
        rx = rng.uniform(0.03, 0.09)
        ry = rng.uniform(0.04, 0.12)
        intensity = rng.uniform(0.12, 0.3)
        dx = np.minimum(np.abs(x - cx), 1.0 - np.abs(x - cx))
        dy = np.abs(y - cy)
        ring = np.exp(-((dx / rx) ** 2 + (dy / ry) ** 2) * 2.5)
        core = np.exp(-((dx / (rx * 0.45)) ** 2 + (dy / (ry * 0.42)) ** 2) * 4.2)
        result += ring * intensity
        result -= core * intensity * 0.6
    return result


def add_sparkles(field: np.ndarray, seed: int, amount: float) -> np.ndarray:
    rng = np.random.default_rng(seed)
    mask = rng.random(field.shape, dtype=np.float32)
    sparkle = np.clip((mask - (1.0 - amount)) / max(amount, 1e-6), 0.0, 1.0)
    return field + sparkle ** 4 * 0.42


def generate_texture(base_palette: list[np.ndarray], config: dict, seed: int) -> np.ndarray:
    width = WIDTH
    height = HEIGHT
    x = np.linspace(0.0, math.tau, width, endpoint=False, dtype=np.float32)[None, :]
    y = np.linspace(-1.0, 1.0, height, dtype=np.float32)[:, None]

    main_noise = periodic_field(width, height, seed + 11, 1.0, 1.0)
    flow_noise = periodic_field(width, height, seed + 29, 1.8, 1.4)
    fine_noise = periodic_field(width, height, seed + 47, 3.4, 2.1)

    lat_falloff = 1.0 - np.abs(y) ** 1.6
    warp = flow_noise * config["swirl_strength"] * 2.2 + fine_noise * 1.35
    bands = 0.5 + 0.5 * np.sin(y * config["band_freq"] * math.pi + warp + np.sin(x * 0.45) * 0.2)
    swirls = 0.5 + 0.5 * np.sin(x * config["swirl_freq"] + y * (2.1 + config["swirl_strength"] * 0.8) + main_noise * 5.0)
    plumes = 0.5 + 0.5 * np.cos((x * 0.75 - y * 3.8) + flow_noise * 4.4)
    cloud_mask = smoothstep(-0.18, 0.38, main_noise * 0.95 + fine_noise * 0.55)

    equatorial_glow = np.exp(-(y / 0.52) ** 2)
    polar_curl = np.clip(1.0 - equatorial_glow, 0.0, 1.0) * (0.45 + 0.55 * swirls)
    field = (
        bands * 0.4
        + swirls * 0.24
        + plumes * 0.14
        + cloud_mask * config["cloud_strength"] * 0.32
        + equatorial_glow * 0.18
        + polar_curl * 0.08
    )

    field *= 0.84 + lat_falloff * 0.22
    field += fine_noise * 0.16 + flow_noise * 0.08
    field = add_storms(field, seed + 71, config["storm_count"])
    field = add_sparkles(field, seed + 101, config["sparkle_strength"])

    field = (field - field.min()) / max(field.max() - field.min(), 1e-6)
    field = np.clip((field - 0.5) * config["contrast"] + 0.5, 0.0, 1.0)
    field = np.power(field, 0.92)

    palette = remap_palette(base_palette, config)
    stops = np.linspace(0.0, 1.0, len(palette), dtype=np.float32)
    channels = [np.interp(field, stops, palette[:, channel]) for channel in range(3)]
    rgb = np.stack(channels, axis=-1)

    warm_haze = np.clip(equatorial_glow * 0.3 + cloud_mask * 0.18, 0.0, 1.0)[..., None]
    rgb = rgb * (1.0 - warm_haze * 0.18) + np.array(config["accent"], dtype=np.float32) * warm_haze * 0.18

    return np.clip(rgb, 0, 255).astype(np.uint8)


def render_preview(texture: np.ndarray, diameter: int = 720) -> Image.Image:
    texture_image = Image.fromarray(texture, mode="RGB")
    texture_pixels = np.asarray(texture_image, dtype=np.uint8)
    height, width = texture_pixels.shape[:2]

    canvas_size = diameter + 180
    background = Image.new("RGBA", (canvas_size, canvas_size), (4, 7, 16, 255))
    draw = ImageDraw.Draw(background, "RGBA")
    center = canvas_size / 2

    halo_box = (
        center - diameter * 0.73,
        center - diameter * 0.73,
        center + diameter * 0.73,
        center + diameter * 0.73,
    )
    draw.ellipse(halo_box, fill=(255, 194, 92, 28))
    draw.ellipse(
        (
            center - diameter * 0.58,
            center - diameter * 0.58,
            center + diameter * 0.58,
            center + diameter * 0.58,
        ),
        fill=(255, 236, 176, 24),
    )

    out = np.zeros((canvas_size, canvas_size, 4), dtype=np.uint8)
    yy, xx = np.mgrid[0:canvas_size, 0:canvas_size]
    nx = (xx - center) / (diameter / 2)
    ny = (yy - center) / (diameter / 2)
    rr2 = nx * nx + ny * ny
    mask = rr2 <= 1.0
    nz = np.sqrt(np.clip(1.0 - rr2, 0.0, 1.0))

    lon = (np.arctan2(nx, nz) / math.tau + 0.5) % 1.0
    lat = np.arcsin(np.clip(ny, -1.0, 1.0)) / math.pi + 0.5
    tx = np.clip((lon * (width - 1)).astype(np.int32), 0, width - 1)
    ty = np.clip((lat * (height - 1)).astype(np.int32), 0, height - 1)
    sampled = texture_pixels[ty, tx].astype(np.float32)

    light = np.array([-0.55, -0.3, 0.78], dtype=np.float32)
    brightness = np.clip(nx * light[0] + ny * light[1] + nz * light[2], 0.0, 1.0)
    rim = np.power(np.clip(1.0 - nz, 0.0, 1.0), 1.6)
    shading = 0.32 + brightness * 0.82
    glow = rim * 0.26

    planet = sampled * shading[..., None]
    planet += np.array([255, 221, 150], dtype=np.float32) * glow[..., None]
    planet = np.clip(planet, 0, 255).astype(np.uint8)

    out[..., 3] = 255
    out[mask, :3] = planet[mask]
    out[~mask, 3] = 0

    sphere = Image.fromarray(out, mode="RGBA")
    background.alpha_composite(sphere)
    return background


def build_contact_sheet(cards: list[tuple[str, Image.Image]]) -> Image.Image:
    card_w = 680
    card_h = 520
    columns = 2
    rows = math.ceil(len(cards) / columns)
    sheet = Image.new("RGB", (columns * card_w + 72, rows * card_h + 72), (2, 4, 10))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default()

    for index, (title, preview) in enumerate(cards):
        col = index % columns
        row = index // columns
        x = 36 + col * card_w
        y = 36 + row * card_h

        draw.rounded_rectangle((x, y, x + 632, y + 468), radius=28, fill=(7, 11, 22), outline=(42, 58, 88), width=2)
        preview_resized = preview.resize((560, 560), Image.Resampling.LANCZOS)
        sheet.paste(preview_resized.crop((0, 20, 560, 460)), (x + 36, y + 18), preview_resized.crop((0, 20, 560, 460)))
        draw.text((x + 36, y + 424), title, fill=(241, 228, 190), font=font)

    return sheet


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    base_palette = palette_from_reference(REFERENCE_IMAGE)
    cards: list[tuple[str, Image.Image]] = []

    for index, config in enumerate(VARIANTS):
        texture = generate_texture(base_palette, config, seed=4100 + index * 113)
        texture_image = Image.fromarray(texture, mode="RGB")
        texture_path = OUTPUT_DIR / f"{config['slug']}.png"
        texture_image.save(texture_path, format="PNG")

        preview = render_preview(texture)
        preview_path = OUTPUT_DIR / f"{config['slug']}-preview.png"
        preview.save(preview_path, format="PNG")
        cards.append((config["title"], preview))
        print(texture_path)

    contact_sheet = build_contact_sheet(cards)
    contact_path = OUTPUT_DIR / "planet-texture-collection.png"
    contact_sheet.save(contact_path, format="PNG")
    print(contact_path)


if __name__ == "__main__":
    main()
