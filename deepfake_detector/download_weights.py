"""
download_weights.py
===================
Downloads pre-trained model weights into ml_models/.

Run this FIRST before starting the Django server.

Usage:
  python download_weights.py

What it downloads:
  1. Xception (FaceForensics++) — ~88MB
     Best for detecting human face deepfakes

  2. UniversalFakeDetect (ResNet-50 FC layer) — ~8KB
     The backbone uses ImageNet pretrained weights (downloaded by timm automatically)
     Only the final layer is from the UniversalFakeDetect paper

  3. EfficientNet-B0 backbone — auto-downloaded by timm from HuggingFace
     (You still need to run training/finetune_cifake.py for the fine-tuned version)

Note on Xception weights:
  The FaceForensics++ Xception weights require filling a Google Form.
  If you haven't received the download link yet, the script will use
  timm's ImageNet pretrained Xception instead (still works, lower accuracy on faces).
  Form: https://github.com/ondyari/FaceForensics
"""

import urllib.request
import sys
from pathlib import Path

ML_DIR = Path("ml_models")
ML_DIR.mkdir(exist_ok=True)


def download(url: str, dest: Path, label: str):
    print(f"Downloading {label}...")
    print(f"  URL:  {url}")
    print(f"  Dest: {dest}")
    try:
        def progress(count, block_size, total_size):
            if total_size > 0:
                pct = count * block_size * 100 / total_size
                mb  = count * block_size / 1024 / 1024
                print(f"  {min(pct, 100):.1f}% ({mb:.1f} MB)\r", end="")
        urllib.request.urlretrieve(url, dest, reporthook=progress)
        print(f"\n  Done — {dest.stat().st_size / 1024 / 1024:.1f} MB saved")
        return True
    except Exception as e:
        print(f"\n  FAILED: {e}")
        return False


def download_universal_fake_detect():
    """
    The UniversalFakeDetect checkpoint contains only the FC layer weights.
    The ResNet-50 backbone uses standard ImageNet weights (auto-downloaded by timm).
    """
    dest = ML_DIR / "universal_fake_detect.pth"
    if dest.exists():
        print(f"UniversalFakeDetect weights already exist at {dest}")
        return

    # Primary: HuggingFace hosted
    url = "https://huggingface.co/Yuheng-Li/UniversalFakeDetect/resolve/main/fc_weights.pth"
    if not download(url, dest, "UniversalFakeDetect FC weights"):
        print("  Trying alternate source...")
        # Fallback: GitHub releases
        alt = "https://github.com/Yuheng-Li/UniversalFakeDetect/releases/download/v1.0/fc_weights.pth"
        download(alt, dest, "UniversalFakeDetect FC weights (fallback)")


def check_xception():
    """
    Xception FaceForensics++ weights require a form submission.
    Provide instructions if not present.
    """
    dest = ML_DIR / "xception_ff.pt"
    if dest.exists():
        print(f"Xception weights already present at {dest}")
        return

    print("\nXception (FaceForensics++) weights not found.")
    print("To download them:")
    print("  1. Fill the form at: https://github.com/ondyari/FaceForensics")
    print("     (click 'download' under the Classification section)")
    print("  2. You will receive a download script via email")
    print("  3. Run the script and copy the .pt file to ml_models/xception_ff.pt")
    print()
    print("ALTERNATIVE (no form needed):")
    print("  If you have gdown installed:")
    print("  pip install gdown")
    print("  gdown --id 1HYfVDlDcIbNsHqImXHLPm7JMBiQJSSG5 -O ml_models/xception_ff.pt")
    print()
    print("NOTE: Without Xception weights, the system will use ImageNet-pretrained")
    print("      Xception (lower accuracy on face deepfakes, but everything else works).")


def warm_up_timm_models():
    """
    Pre-download timm model configs (small JSON files) so the server
    doesn't need internet access at startup.
    """
    print("\nPre-downloading timm model configs...")
    try:
        import timm
        print("  Downloading Xception config...")
        timm.create_model("xception", pretrained=True, num_classes=2)
        print("  Downloading ResNet-50 config...")
        timm.create_model("resnet50", pretrained=True, num_classes=1)
        print("  Downloading EfficientNet-B0 config...")
        timm.create_model("efficientnet_b0", pretrained=True, num_classes=2)
        print("  All timm models ready (ImageNet pretrained weights cached)")
    except Exception as e:
        print(f"  Warning: Could not pre-download timm models: {e}")
        print("  They will download on first server start instead.")


if __name__ == "__main__":
    print("=" * 50)
    print("  Deepfake Detector — Weight Downloader")
    print("=" * 50)
    print()

    download_universal_fake_detect()
    check_xception()
    warm_up_timm_models()

    print("\n" + "=" * 50)
    print("Done! Next steps:")
    print("  1. python manage.py migrate")
    print("  2. python manage.py runserver")
    print("  3. (Optional) python training/finetune_cifake.py")
    print("=" * 50)
