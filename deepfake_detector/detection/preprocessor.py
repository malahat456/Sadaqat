"""
preprocessor.py
===============
Converts an uploaded image file into a normalised PyTorch tensor
ready for inference with any of the detection models.

Pipeline:
  1. Open image with Pillow (handles JPEG, PNG, WebP, TIFF, BMP, etc.)
  2. Convert to RGB (drops alpha channel, handles grayscale)
  3. Resize to 224×224 (standard for all three models)
  4. Normalise with ImageNet mean/std
  5. Return (1, 3, 224, 224) float32 tensor
"""

import io
import torch
import torchvision.transforms as T
from PIL import Image, UnidentifiedImageError


# Standard ImageNet normalisation used by all three models
TRANSFORM = T.Compose([
    T.Resize((224, 224)),
    T.ToTensor(),
    T.Normalize(
        mean=[0.485, 0.456, 0.406],
        std =[0.229, 0.224, 0.225],
    ),
])


def preprocess_image(image_file) -> torch.Tensor:
    """
    Args:
        image_file: Django InMemoryUploadedFile or any file-like object.

    Returns:
        torch.Tensor of shape (1, 3, 224, 224), dtype float32.

    Raises:
        ValueError: if the file is not a valid image.
    """
    try:
        image_file.seek(0)
        raw = image_file.read()
        image_file.seek(0)

        img = Image.open(io.BytesIO(raw)).convert("RGB")
        tensor = TRANSFORM(img)
        return tensor.unsqueeze(0)  # add batch dimension → (1, 3, 224, 224)

    except UnidentifiedImageError:
        raise ValueError("Uploaded file is not a valid image.")
    except Exception as e:
        raise ValueError(f"Could not preprocess image: {e}")


def get_image_info(image_file) -> dict:
    """
    Returns basic image metadata for logging / response enrichment.
    """
    try:
        image_file.seek(0)
        img = Image.open(image_file)
        info = {
            "format": img.format,
            "mode":   img.mode,
            "width":  img.width,
            "height": img.height,
        }
        image_file.seek(0)
        return info
    except Exception:
        return {"format": "unknown", "mode": "unknown", "width": 0, "height": 0}
