"""
training/finetune_cifake.py
===========================
Fine-tunes EfficientNet-B0 on the CIFAKE dataset.

CIFAKE dataset structure (after unzip):
  datasets/cifake/
    train/
      REAL/   (60,000 images — CIFAR-10 real photos)
      FAKE/   (60,000 images — AI-generated counterparts)
    test/
      REAL/   (10,000 images)
      FAKE/   (10,000 images)

Download CIFAKE:
  pip install kaggle
  kaggle datasets download -d birdy654/cifake-real-and-ai-generated-synthetic-images
  unzip cifake*.zip -d datasets/cifake

Usage:
  # From project root (deepfake_detector/)
  python training/finetune_cifake.py

  # Or run in background while you code:
  python training/finetune_cifake.py &

Output:
  ml_models/efficientnet_cifake.pt  (saved every epoch, best checkpoint kept)
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import torch
import timm
import torch.nn as nn
from torch.utils.data import DataLoader, WeightedRandomSampler
from torchvision import datasets, transforms
from pathlib import Path
import time

# ── Config ─────────────────────────────────────────────────────────────────────
DATASET_PATH = Path("datasets/cifake")
SAVE_PATH    = Path("ml_models/efficientnet_cifake.pt")
EPOCHS       = 15
BATCH_SIZE   = 128
LR           = 3e-4
WEIGHT_DECAY = 1e-4
UNFREEZE_AT  = 5   # Epoch at which to unfreeze the backbone

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"Training device: {DEVICE}")
print(f"Dataset path:    {DATASET_PATH.resolve()}")
print(f"Save path:       {SAVE_PATH.resolve()}")

# ── Transforms ─────────────────────────────────────────────────────────────────
TRAIN_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomVerticalFlip(p=0.1),
    transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.1),
    transforms.RandomRotation(degrees=10),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

VAL_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])


def check_dataset():
    if not DATASET_PATH.exists():
        print(f"\nERROR: Dataset not found at {DATASET_PATH.resolve()}")
        print("Download it with:")
        print("  pip install kaggle")
        print("  kaggle datasets download -d birdy654/cifake-real-and-ai-generated-synthetic-images")
        print("  unzip cifake*.zip -d datasets/cifake")
        sys.exit(1)

    train_real = DATASET_PATH / "train" / "REAL"
    train_fake = DATASET_PATH / "train" / "FAKE"
    if not train_real.exists() or not train_fake.exists():
        print(f"ERROR: Expected REAL/ and FAKE/ subfolders inside {DATASET_PATH}/train/")
        sys.exit(1)

    real_count = len(list(train_real.glob("*")))
    fake_count = len(list(train_fake.glob("*")))
    print(f"Dataset found: {real_count} real images, {fake_count} fake images in training set")


def train():
    check_dataset()

    # ── Load datasets ──────────────────────────────────────────────────────────
    train_ds = datasets.ImageFolder(DATASET_PATH / "train", transform=TRAIN_TRANSFORM)
    val_ds   = datasets.ImageFolder(DATASET_PATH / "test",  transform=VAL_TRANSFORM)

    print(f"Class mapping: {train_ds.class_to_idx}")
    # ImageFolder sorts alphabetically: FAKE=0, REAL=1
    # We want FAKE=1 (AI), REAL=0 for consistency with our API
    # Verify:
    if train_ds.class_to_idx.get("FAKE") == 0:
        print("Note: FAKE=0, REAL=1 in this dataset. Will remap predictions in model output.")
    else:
        print("Class mapping OK: REAL=0, FAKE=1")

    train_dl = DataLoader(
        train_ds,
        batch_size=BATCH_SIZE,
        shuffle=True,
        num_workers=2,
        pin_memory=(DEVICE.type == "cuda"),
    )
    val_dl = DataLoader(
        val_ds,
        batch_size=BATCH_SIZE,
        shuffle=False,
        num_workers=2,
        pin_memory=(DEVICE.type == "cuda"),
    )

    # ── Model ──────────────────────────────────────────────────────────────────
    model = timm.create_model("efficientnet_b0", pretrained=True, num_classes=2)

    # Freeze backbone, only train classifier head initially
    for param in model.parameters():
        param.requires_grad = False
    for param in model.classifier.parameters():
        param.requires_grad = True

    model = model.to(DEVICE)

    optimizer = torch.optim.AdamW(model.parameters(), lr=LR, weight_decay=WEIGHT_DECAY)
    criterion = nn.CrossEntropyLoss(label_smoothing=0.1)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=EPOCHS, eta_min=1e-6)

    best_acc = 0.0
    best_epoch = 0
    SAVE_PATH.parent.mkdir(parents=True, exist_ok=True)

    print(f"\nStarting training for {EPOCHS} epochs...\n")

    for epoch in range(1, EPOCHS + 1):
        epoch_start = time.time()

        # Unfreeze full backbone at UNFREEZE_AT epoch
        if epoch == UNFREEZE_AT:
            print(f"  [Epoch {epoch}] Unfreezing backbone — full model now training")
            for param in model.parameters():
                param.requires_grad = True
            # Reduce LR after unfreezing
            for g in optimizer.param_groups:
                g["lr"] = LR * 0.1

        # ── Train ──────────────────────────────────────────────────────────────
        model.train()
        train_loss = 0.0
        train_correct = 0
        train_total = 0

        for batch_idx, (images, labels) in enumerate(train_dl):
            images, labels = images.to(DEVICE), labels.to(DEVICE)
            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()

            train_loss    += loss.item()
            train_correct += (outputs.argmax(1) == labels).sum().item()
            train_total   += labels.size(0)

            if (batch_idx + 1) % 100 == 0:
                print(f"  Epoch {epoch} | Step {batch_idx+1}/{len(train_dl)} | Loss: {loss.item():.4f}")

        scheduler.step()
        train_acc = 100 * train_correct / train_total

        # ── Validate ───────────────────────────────────────────────────────────
        model.eval()
        val_correct = 0
        val_total = 0
        val_loss = 0.0
        tp = fp = tn = fn = 0

        with torch.no_grad():
            for images, labels in val_dl:
                images, labels = images.to(DEVICE), labels.to(DEVICE)
                outputs = model(images)
                val_loss += criterion(outputs, labels).item()
                preds = outputs.argmax(1)
                val_correct += (preds == labels).sum().item()
                val_total   += labels.size(0)
                # Confusion matrix (FAKE=label 0 or 1 depending on dataset mapping)
                fake_class = train_ds.class_to_idx.get("FAKE", 1)
                real_class = train_ds.class_to_idx.get("REAL", 0)
                tp += ((preds == fake_class) & (labels == fake_class)).sum().item()
                tn += ((preds == real_class) & (labels == real_class)).sum().item()
                fp += ((preds == fake_class) & (labels == real_class)).sum().item()
                fn += ((preds == real_class) & (labels == fake_class)).sum().item()

        val_acc       = 100 * val_correct / val_total
        precision     = tp / (tp + fp + 1e-8)
        recall        = tp / (tp + fn + 1e-8)
        f1            = 2 * precision * recall / (precision + recall + 1e-8)
        epoch_time    = time.time() - epoch_start

        print(f"\nEpoch {epoch:02d}/{EPOCHS} ({epoch_time:.1f}s)")
        print(f"  Train — Loss: {train_loss/len(train_dl):.4f} | Acc: {train_acc:.2f}%")
        print(f"  Val   — Loss: {val_loss/len(val_dl):.4f}   | Acc: {val_acc:.2f}%")
        print(f"  Metrics — Precision: {precision:.3f} | Recall: {recall:.3f} | F1: {f1:.3f}")
        print(f"  Confusion — TP:{tp} TN:{tn} FP:{fp} FN:{fn}")

        if val_acc > best_acc:
            best_acc = val_acc
            best_epoch = epoch
            torch.save(model.state_dict(), SAVE_PATH)
            print(f"  *** New best! Saved to {SAVE_PATH} (val_acc={best_acc:.2f}%) ***")
        print()

    print(f"\nTraining complete.")
    print(f"Best validation accuracy: {best_acc:.2f}% at epoch {best_epoch}")
    print(f"Model saved to: {SAVE_PATH.resolve()}")


if __name__ == "__main__":
    train()
