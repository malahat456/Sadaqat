import torch
import torch.nn.functional as F
from .models_loader import get_models, DEVICE
from .preprocessor import preprocess_image

MODEL_WEIGHTS = {
    "vit_deepfake": 0.40,
    "universal":    0.35,
    "efficientnet": 0.25,
}

def _infer_vit_deepfake(model, tensor: torch.Tensor) -> float:
    """ViT — returns probability of Deepfake (index 1)."""
    with torch.no_grad():
        outputs = model(pixel_values=tensor.to(DEVICE))
        probs = F.softmax(outputs.logits, dim=1)
        return float(probs[0][1])

def _infer_universal(model, tensor: torch.Tensor) -> float:
    """UniversalFakeDetect — single sigmoid output."""
    with torch.no_grad():
        out = model(tensor.to(DEVICE))
        return float(torch.sigmoid(out)[0][0])

def _infer_efficientnet(model, tensor: torch.Tensor) -> float:
    """
    EfficientNet-B0 CIFAKE.
    Class mapping: FAKE=0, REAL=1
    We want probability of FAKE, which is index 0.
    """
    with torch.no_grad():
        out = model(tensor.to(DEVICE))
        probs = F.softmax(out, dim=1)
        return float(probs[0][0])  # index 0 = FAKE probability

_INFER_FN = {
    "vit_deepfake": _infer_vit_deepfake,
    "universal":    _infer_universal,
    "efficientnet": _infer_efficientnet,
}

def run_ensemble(image_file) -> dict:
    models = get_models()
    tensor = preprocess_image(image_file)

    raw_scores = {}
    for name, model in models.items():
        raw_scores[name] = round(_INFER_FN[name](model, tensor), 4)

    model_score = sum(
        MODEL_WEIGHTS[name] * score
        for name, score in raw_scores.items()
    )

    return {
        "factor_scores": {
            "facial_deepfake":       raw_scores["vit_deepfake"],
            "ai_generation_pattern": raw_scores["universal"],
            "texture_artifacts":     raw_scores["efficientnet"],
        },
        "model_score":       round(model_score, 4),
        "individual_scores": raw_scores,
    }