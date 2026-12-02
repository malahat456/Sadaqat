"""
views.py
========
Django REST Framework views for the deepfake detection API.

Endpoints:
  POST /api/detect/          — main detection endpoint
  GET  /api/health/          — health check (checks if models are loaded)
  POST /api/detect/exif-only/ — run only the EXIF analyzer (fast, no GPU needed)
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator

from .ensemble import run_ensemble
from .exif_analyzer import analyze_exif
from .preprocessor import get_image_info

import time

ALLOWED_CONTENT_TYPES = {
    "image/jpeg", "image/jpg", "image/png",
    "image/webp", "image/tiff", "image/bmp",
}

# Final ensemble weights: ML models vs EXIF
ML_WEIGHT   = 0.60
EXIF_WEIGHT = 0.40


def _score_to_label(score: float) -> str:
    """Convert a 0-1 AI probability into a human-readable label."""
    if score >= 0.80:
        return "Almost certainly AI-generated"
    elif score >= 0.65:
        return "Likely AI-generated"
    elif score >= 0.50:
        return "Possibly AI-generated"
    elif score >= 0.35:
        return "Possibly real"
    elif score >= 0.20:
        return "Likely real"
    else:
        return "Almost certainly real"


@method_decorator(csrf_exempt, name='dispatch')
class DetectView(APIView):
    """
    POST /api/detect/
    -----------------
    Accepts a multipart form upload with an 'image' field.
    Returns a full detection report including:
      - factor_scores: per-signal AI probability (0-1)
      - overall_score: final blended score
      - verdict: "AI GENERATED" or "REAL"
      - confidence_percent: 0-100
      - exif_details: metadata analysis breakdown
      - image_info: format, dimensions
      - processing_time_ms: latency
    """

    def post(self, request):
        t_start = time.time()

        # ── Validate upload ────────────────────────────────────────────────────
        image_file = request.FILES.get("image")
        if not image_file:
            return Response(
                {"error": "No image uploaded. Send a multipart/form-data POST with field name 'image'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        content_type = getattr(image_file, 'content_type', 'image/jpeg').lower()
        if content_type == 'application/octet-stream':
            content_type = 'image/jpeg'  # assume JPEG if unknown

        if not any(t in content_type for t in ['image', 'octet']):
            return Response(
                {"error": f"Unsupported file type: {content_type}"},
                status=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            )   

        # ── Image info (non-blocking) ──────────────────────────────────────────
        image_info = get_image_info(image_file)

        # ── EXIF analysis ──────────────────────────────────────────────────────
        try:
            exif_result = analyze_exif(image_file)
        except Exception as e:
            exif_result = {
                "ai_probability": 0.5,
                "verdict": "UNKNOWN",
                "confidence": 0.0,
                "reasons": [f"EXIF analysis failed: {str(e)}"],
                "metadata": {},
            }

        # ── ML model ensemble ──────────────────────────────────────────────────
        try:
            ml_result = run_ensemble(image_file)
        except ValueError as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except Exception as e:
            return Response(
                {"error": f"Model inference failed: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # ── Combine scores ─────────────────────────────────────────────────────
        overall_score = (
            ml_result["model_score"] * ML_WEIGHT +
            exif_result["ai_probability"] * EXIF_WEIGHT
        )
        overall_score = round(min(1.0, max(0.0, overall_score)), 4)

        verdict = "AI GENERATED" if overall_score >= 0.50 else "REAL"
        # Confidence: 0 = uncertain, 100 = certain
        confidence_percent = round(abs(overall_score - 0.5) * 200, 1)

        processing_ms = round((time.time() - t_start) * 1000, 1)

        return Response({
            # ── Top-level verdict ──────────────────────────────────────────────
            "verdict":             verdict,
            "verdict_label":       _score_to_label(overall_score),
            "overall_score":       overall_score,
            "confidence_percent":  confidence_percent,

            # ── Per-factor breakdown (shown as progress bars in UI) ────────────
            "factor_scores": {
                "facial_deepfake": {
                    "score":       ml_result["factor_scores"]["facial_deepfake"],
                    "label":       "Facial deepfake patterns",
                    "description": "Xception model trained on FaceForensics++ — detects face-swaps, face-reenactment, and GAN face synthesis",
                },
                "ai_generation_pattern": {
                    "score":       ml_result["factor_scores"]["ai_generation_pattern"],
                    "label":       "AI generation signature",
                    "description": "UniversalFakeDetect ResNet-50 — detects GAN and diffusion model fingerprints across any image type",
                },
                "texture_artifacts": {
                    "score":       ml_result["factor_scores"]["texture_artifacts"],
                    "label":       "Texture & blending artifacts",
                    "description": "EfficientNet-B0 fine-tuned on CIFAKE — detects unnatural textures, over-smoothing, and blending errors",
                },
                "metadata_analysis": {
                    "score":       exif_result["ai_probability"],
                    "label":       "Metadata & EXIF analysis",
                    "description": "Heuristic analysis of EXIF, XMP, file format, GPS, DPI, and camera fields",
                },
            },

            # ── EXIF details ───────────────────────────────────────────────────
            "exif_details": {
                "verdict":    exif_result["verdict"],
                "confidence": exif_result["confidence"],
                "reasons":    exif_result["reasons"],
                "metadata":   exif_result["metadata"],
            },

            # ── Image info ─────────────────────────────────────────────────────
            "image_info": image_info,

            # ── Debug / documentation ──────────────────────────────────────────
            "processing_time_ms":  processing_ms,
            "model_weights_used": {
                "ml_ensemble": ML_WEIGHT,
                "exif":        EXIF_WEIGHT,
            },
        })


@method_decorator(csrf_exempt, name='dispatch')
class HealthView(APIView):
    """
    GET /api/health/
    ----------------
    Returns model load status and device info.
    Useful for monitoring and documentation.
    """

    def get(self, request):
        from .models_loader import _models, DEVICE
        return Response({
            "status":        "ok",
            "models_loaded": list(_models.keys()) if _models else [],
            "device":        str(DEVICE),
            "message":       "All systems operational" if _models else "Models not yet loaded — first request will trigger load",
        })


@method_decorator(csrf_exempt, name='dispatch')
class ExifOnlyView(APIView):
    """
    POST /api/detect/exif-only/
    ----------------------------
    Fast endpoint that only runs the EXIF analysis — no GPU, no models.
    Useful for quick pre-screening before sending to the full detection pipeline.
    """

    def post(self, request):
        image_file = request.FILES.get("image")
        if not image_file:
            return Response({"error": "No image uploaded."}, status=400)

        result = analyze_exif(image_file)
        return Response(result)
