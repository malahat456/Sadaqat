"""
models_loader.py
================
Loads all pre-trained detection models into memory ONCE at startup.
Supports three models:
  1. Xception       — FaceForensics++ weights (best for human face deepfakes)
  2. UniversalFakeDetect — ResNet-50 (detects GAN + Diffusion images)
  3. EfficientNet-B0 — fine-tuned on CIFAKE (general AI image detection)

If weight files are missing, models fall back to ImageNet pre-trained
weights with a warning. The system still works but with lower accuracy.

Weight files expected in:  ml_models/
  - xception_ff.pt
  - universal_fake_detect.pth
  - efficientnet_cifake.pt  (produced by training/finetune_cifake.py)
"""

import torch
import torch.nn as nn
import timm
from pathlib import Path

MODELS_DIR = Path(__file__).parent.parent / "ml_models"
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

print(f"[ModelLoader] Using device: {DEVICE}")

_models = {}


def _load_vit_deepfake() -> nn.Module:
    from transformers import ViTForImageClassification
    weights_path = MODELS_DIR / "vit_deepfake.pt"

    # Always load architecture from HF first
    model = ViTForImageClassification.from_pretrained(
        "prithivMLmods/Deep-Fake-Detector-v2-Model",
        ignore_mismatched_sizes=True,
    )

    if weights_path.exists():
        state = torch.load(weights_path, map_location=DEVICE)
        model.load_state_dict(state, strict=True)
        print("[ModelLoader] ViT Deepfake: loaded local weights OK")
    else:
        print("[ModelLoader] ViT Deepfake: using HF pretrained weights")

    model.eval()
    return model.to(DEVICE)


def _load_universal_fake_detect() -> nn.Module:
    """
    UniversalFakeDetect — ResNet-50 with a single sigmoid output.
    Output > 0.5 means FAKE.
    Download: https://github.com/Yuheng-Li/UniversalFakeDetect
    """
    model = timm.create_model("resnet50", pretrained=True, num_classes=1)
    weights_path = MODELS_DIR / "universal_fake_detect.pth"

    if weights_path.exists():
        state = torch.load(weights_path, map_location=DEVICE)
        # Only the final FC layer weights are stored in this checkpoint
        if "fc.weight" in state:
            model.fc.weight.data = state["fc.weight"]
            model.fc.bias.data   = state["fc.bias"]
            print("[ModelLoader] UniversalFakeDetect: loaded custom FC weights")
        else:
            model.load_state_dict(state, strict=False)
            print("[ModelLoader] UniversalFakeDetect: loaded full checkpoint")
    else:
        print("[ModelLoader] UniversalFakeDetect: weight file not found at ml_models/universal_fake_detect.pth")
        print("              Using ImageNet pretrained ResNet-50 (weaker)")
        print("              Download from: https://github.com/Yuheng-Li/UniversalFakeDetect")

    model.eval()
    return model.to(DEVICE)


def _load_efficientnet_cifake() -> nn.Module:
    """
    EfficientNet-B0 fine-tuned on CIFAKE dataset.
    Binary classifier: 0=REAL, 1=FAKE (CIFAKE uses REAL/FAKE folder names).
    Produced by: training/finetune_cifake.py
    """
    model = timm.create_model("efficientnet_b0", pretrained=True, num_classes=2)
    weights_path = MODELS_DIR / "efficientnet_cifake.pt"

    if weights_path.exists():
        model.load_state_dict(torch.load(weights_path, map_location=DEVICE))
        print("[ModelLoader] EfficientNet-CIFAKE: loaded fine-tuned weights")
    else:
        print("[ModelLoader] EfficientNet-CIFAKE: weight file not found at ml_models/efficientnet_cifake.pt")
        print("              Run training/finetune_cifake.py to generate it")
        print("              Using ImageNet pretrained (will give random results for now)")

    model.eval()
    return model.to(DEVICE)


def get_models():
    global _models
    if not _models:
        print("[ModelLoader] Loading all models...")
        _models = {
            "vit_deepfake": _load_vit_deepfake(),
            "universal":    _load_universal_fake_detect(),
            "efficientnet": _load_efficientnet_cifake(),
        }
        print(f"[ModelLoader] All models ready on {DEVICE}")
    return _models