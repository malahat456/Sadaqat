"""
exif_analyzer.py
================
Parses EXIF (and XMP/IPTC when available) and applies heuristics to
determine whether an image is AI-generated or from a real camera.

Heuristics applied:
  - Presence of AI tool names in Software or XMP fields
    (Stable Diffusion, DALL-E, Midjourney, Firefly, etc.)
  - Presence / absence of typical camera EXIF fields
    (Make / Model / ExposureTime / FNumber / ISO / FocalLength / Flash)
  - File type patterns (PNG with zero EXIF = common AI export)
  - Known camera vendor signals (Canon, Nikon, Sony, Apple, etc.)
  - GPS coordinates presence (real outdoor photos often have GPS)
  - DPI / resolution heuristics (AI exports often use exactly 72 or 96 DPI)
  - Image dimensions that match common AI generator outputs

Returns:
  {
    "ai_probability": float 0.0–1.0,
    "verdict": "AI" | "REAL",
    "confidence": float 0.0–1.0,
    "reasons": [str, ...],
    "metadata": { format, exif_field_count, has_gps, software, ... }
  }
"""

import io
import exifread
from PIL import Image

def _safe(val):
    """Convert exifread types to plain Python types safe for JSON."""
    if val is None:
        return None
    try:
        return float(val)
    except Exception:
        return str(val)
# ── Known AI tool names that appear in Software / XMP fields ──────────────────
AI_TOOL_NAMES = [
    "stable diffusion", "stablediffusion",
    "dall-e", "dall·e", "dalle",
    "midjourney",
    "adobe firefly", "firefly",
    "leonardo.ai", "leonardo",
    "nightcafe",
    "runway",
    "canva ai", "canva",
    "bing image creator", "bing image",
    "imagen",
    "artbreeder",
    "craiyon", "dall-e mini",
    "novel ai", "novelai",
    "automatic1111",  # Stable Diffusion WebUI
    "comfyui",
    "invokeai",
    "dreamstudio",
    "getimg.ai",
    "generative fill",  # Adobe Photoshop AI
    "ai generated",
    "synthetically generated",
]

# ── Known camera vendor strings ───────────────────────────────────────────────
CAMERA_VENDORS = [
    "canon", "nikon", "sony", "apple", "samsung", "fujifilm", "fuji",
    "olympus", "panasonic", "leica", "hasselblad", "gopro", "dji",
    "huawei", "xiaomi", "google", "motorola", "oneplus", "lg electronics",
    "ricoh", "pentax", "sigma", "kodak", "phase one",
]

# ── EXIF fields that real cameras almost always populate ─────────────────────
CAMERA_EXIF_FIELDS = [
    "Image Make",
    "Image Model",
    "EXIF ExposureTime",
    "EXIF FNumber",
    "EXIF ISOSpeedRatings",
    "EXIF FocalLength",
    "EXIF Flash",
    "EXIF ExposureProgram",
    "EXIF MeteringMode",
]

# ── Common AI generator output dimensions ────────────────────────────────────
AI_COMMON_DIMENSIONS = {
    (512, 512), (768, 512), (512, 768),
    (1024, 1024), (1024, 768), (768, 1024),
    (1344, 768), (768, 1344),
    (1152, 896), (896, 1152),
    (1216, 832), (832, 1216),
    (1536, 1024), (1024, 1536),
}


def analyze_exif(image_file) -> dict:
    """
    Main entry point. Accepts any file-like object (Django upload, BytesIO, etc.)
    Returns a dict with ai_probability, verdict, confidence, reasons, metadata.
    """
    reasons = []
    ai_score = 0.0

    # ── Read raw bytes ─────────────────────────────────────────────────────────
    image_file.seek(0)
    raw_bytes = image_file.read()
    image_file.seek(0)

    # ── Parse EXIF with exifread ───────────────────────────────────────────────
    try:
        tags = exifread.process_file(
            io.BytesIO(raw_bytes),
            details=True,
            strict=False,
        )
    except Exception:
        tags = {}

    # ── Open with Pillow for format / XMP / dimensions ────────────────────────
    try:
        pil_img = Image.open(io.BytesIO(raw_bytes))
        fmt    = pil_img.format or "UNKNOWN"
        width  = pil_img.width
        height = pil_img.height
        dpi    = pil_img.info.get("dpi", None)
        xmp    = pil_img.info.get("xmp", b"")
    except Exception:
        fmt, width, height, dpi, xmp = "UNKNOWN", 0, 0, None, b""

    # ─────────────────────────────────────────────────────────────────────────
    # HEURISTIC 1 — Software / ProcessingSoftware field
    # ─────────────────────────────────────────────────────────────────────────
    software_tag = tags.get("Image Software") or tags.get("Image ProcessingSoftware")
    if software_tag:
        sw_val = str(software_tag).lower()
        matched_tool = None
        for tool in AI_TOOL_NAMES:
            if tool in sw_val:
                matched_tool = tool
                break
        if matched_tool:
            reasons.append(f"AI tool name found in Software field: '{software_tag}' → strongly suggests AI-generated")
            ai_score += 0.75
        else:
            reasons.append(f"Software field present: '{software_tag}' — no known AI tool name detected")
    else:
        reasons.append("No Software/ProcessingSoftware EXIF field — common in AI-generated exports")
        ai_score += 0.08

    # ─────────────────────────────────────────────────────────────────────────
    # HEURISTIC 2 — Camera EXIF fields (Make, Model, Exposure, ISO, etc.)
    # ─────────────────────────────────────────────────────────────────────────
    present_camera_fields = [f for f in CAMERA_EXIF_FIELDS if f in tags]
    camera_field_count = len(present_camera_fields)

    if camera_field_count >= 6:
        reasons.append(f"Rich camera EXIF data present ({camera_field_count}/9 fields: {', '.join(f.split()[-1] for f in present_camera_fields)}) — strong indicator of real photo")
        ai_score -= 0.30
    elif camera_field_count >= 3:
        reasons.append(f"Partial camera EXIF present ({camera_field_count}/9 fields) — could be real photo with stripped metadata")
        ai_score -= 0.10
    elif camera_field_count == 0:
        reasons.append("Zero camera EXIF fields (no Make/Model/Exposure/ISO/FocalLength) — typical of AI-generated images")
        ai_score += 0.25
    else:
        reasons.append(f"Only {camera_field_count}/9 camera EXIF fields present — metadata may be incomplete")
        ai_score += 0.05

    # ─────────────────────────────────────────────────────────────────────────
    # HEURISTIC 3 — Camera vendor / make
    # ─────────────────────────────────────────────────────────────────────────
    make_tag = tags.get("Image Make")
    if make_tag:
        make_val = str(make_tag).lower()
        matched_vendor = None
        for vendor in CAMERA_VENDORS:
            if vendor in make_val:
                matched_vendor = vendor
                break
        if matched_vendor:
            reasons.append(f"Known camera manufacturer detected in EXIF Make: '{make_tag}' — strong indicator of real photo")
            ai_score -= 0.35
        else:
            reasons.append(f"Unknown manufacturer in EXIF Make: '{make_tag}'")
    else:
        reasons.append("No EXIF Make field (camera manufacturer not recorded)")
        ai_score += 0.08

    # ─────────────────────────────────────────────────────────────────────────
    # HEURISTIC 4 — File format patterns
    # ─────────────────────────────────────────────────────────────────────────
    if fmt == "PNG" and len(tags) == 0:
        reasons.append("PNG format with zero EXIF data — very common export format for AI image generators (SD, DALL-E, Midjourney)")
        ai_score += 0.30
    elif fmt == "PNG" and len(tags) < 3:
        reasons.append("PNG with minimal EXIF — possible AI-generated image (cameras rarely produce plain PNGs)")
        ai_score += 0.15
    elif fmt == "JPEG" and len(tags) > 10:
        reasons.append("JPEG with rich EXIF data — typical of real camera photos")
        ai_score -= 0.10
    elif fmt == "WEBP" and len(tags) == 0:
        reasons.append("WebP with no EXIF — frequently used by AI image generators and web export tools")
        ai_score += 0.18

    # ─────────────────────────────────────────────────────────────────────────
    # HEURISTIC 5 — XMP / comment fields for AI markers
    # ─────────────────────────────────────────────────────────────────────────
    if xmp:
        try:
            xmp_str = xmp.decode("utf-8", errors="ignore").lower()
            matched_xmp_tool = None
            for tool in AI_TOOL_NAMES:
                if tool in xmp_str:
                    matched_xmp_tool = tool
                    break
            if matched_xmp_tool:
                reasons.append(f"AI tool name found in XMP metadata: '{matched_xmp_tool}' — confirms AI-generated")
                ai_score += 0.75
            else:
                reasons.append("XMP metadata present — no AI tool names detected in it")
        except Exception:
            pass
    else:
        reasons.append("No XMP metadata block")

    # ─────────────────────────────────────────────────────────────────────────
    # HEURISTIC 6 — GPS coordinates
    # ─────────────────────────────────────────────────────────────────────────
    has_gps = any(k.startswith("GPS") for k in tags)
    if has_gps:
        lat_tag = tags.get("GPS GPSLatitude")
        reasons.append(f"GPS coordinates present{f' (lat: {lat_tag})' if lat_tag else ''} — real cameras embed location; AI generators never do")
        ai_score -= 0.25
    else:
        reasons.append("No GPS data — most AI-generated images lack GPS (though many real photos also omit GPS)")
        ai_score += 0.05

    # ─────────────────────────────────────────────────────────────────────────
    # HEURISTIC 7 — DPI / resolution
    # ─────────────────────────────────────────────────────────────────────────
    if dpi:
        dpi_x = dpi[0] if isinstance(dpi, tuple) else dpi
        if dpi_x in (72, 96):
            reasons.append(f"DPI is {dpi_x} — screen-resolution DPI commonly set by AI generators and web tools")
            ai_score += 0.10
        elif dpi_x >= 300:
            reasons.append(f"High DPI ({dpi_x}) — typical of camera photos or professional scans")
            ai_score -= 0.10

    # ─────────────────────────────────────────────────────────────────────────
    # HEURISTIC 8 — Image dimensions matching common AI generator outputs
    # ─────────────────────────────────────────────────────────────────────────
    if width > 0 and height > 0:
        if (width, height) in AI_COMMON_DIMENSIONS:
            reasons.append(f"Image dimensions {width}×{height} match common AI generator output sizes (e.g. Stable Diffusion, DALL-E 3)")
            ai_score += 0.20
        else:
            reasons.append(f"Image dimensions {width}×{height} — not a standard AI generator output size")

    # ─────────────────────────────────────────────────────────────────────────
    # HEURISTIC 9 — DateTimeOriginal vs DateTimeDigitized
    # ─────────────────────────────────────────────────────────────────────────
    has_datetime_orig = "EXIF DateTimeOriginal" in tags
    has_datetime_dig  = "EXIF DateTimeDigitized" in tags
    if has_datetime_orig and has_datetime_dig:
        reasons.append("Both DateTimeOriginal and DateTimeDigitized EXIF fields present — real camera characteristic")
        ai_score -= 0.15
    elif not has_datetime_orig and not has_datetime_dig:
        reasons.append("No datetime EXIF fields — AI-generated images typically have no capture timestamp")
        ai_score += 0.08

    # ── Clamp and finalise ────────────────────────────────────────────────────
    ai_score = max(0.0, min(1.0, ai_score))
    verdict  = "AI" if ai_score >= 0.50 else "REAL"
    # Confidence: 0 = completely uncertain (score=0.5), 1 = certain (score=0 or 1)
    confidence = round(abs(ai_score - 0.5) * 2, 3)

    return {
        "ai_probability": round(ai_score, 3),
        "verdict":        verdict,
        "confidence":     confidence,
        "reasons":        reasons,
        "metadata": {
            "format":           fmt,
            "width":            width,
            "height":           height,
            "exif_field_count": len(tags),
            "camera_exif_fields_found": camera_field_count,
            "has_gps":          has_gps,
            "software":         str(software_tag) if software_tag else None,
            "camera_make":      str(tags.get("Image Make"))  if tags.get("Image Make")  else None,
            "camera_model":     str(tags.get("Image Model")) if tags.get("Image Model") else None,
            "dpi":              _safe(dpi[0] if isinstance(dpi, tuple) else dpi),
        }
    }
