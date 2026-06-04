"""Détection de vivacité — rejeter photos / écrans de téléphone."""

from __future__ import annotations

import logging
from typing import Any

import cv2
import numpy as np

logger = logging.getLogger(__name__)

ANTISPOOF_THRESHOLD = 0.55
BLUR_MIN = 80.0
MOIRE_PEAK_RATIO = 45
LBP_ENTROPY_MIN = 5.0
FFT_CENTER_MASK = 10

SPOOF_MESSAGE = "Visage non réel — présentez votre vrai visage"


def spoof_payload(reason: str, bbox: list[float] | None = None) -> dict:
    """Format standard renvoyé au frontend."""
    return {
        "status": "spoof",
        "reason": reason,
        "message": SPOOF_MESSAGE,
        "bbox": bbox,
    }


def _crop_face_bgr(frame_bgr: np.ndarray, bbox: np.ndarray, margin: float = 0.12) -> np.ndarray | None:
    x1, y1, x2, y2 = bbox.astype(int).tolist()
    h, w = frame_bgr.shape[:2]
    bw, bh = max(x2 - x1, 1), max(y2 - y1, 1)
    x1 = max(0, int(x1 - margin * bw))
    y1 = max(0, int(y1 - margin * bh))
    x2 = min(w, int(x2 + margin * bw))
    y2 = min(h, int(y2 + margin * bh))
    if x2 <= x1 or y2 <= y1:
        return None
    crop = frame_bgr[y1:y2, x1:x2]
    return crop if crop.size else None


def is_screen_photo(face_crop_bgr: np.ndarray) -> tuple[bool, str]:
    """
    Filtre flou + moiré (écran / téléphone).
    Retourne (True, raison) si suspect.
    """
    if face_crop_bgr is None or face_crop_bgr.size == 0:
        return True, "flou"

    gray = cv2.cvtColor(face_crop_bgr, cv2.COLOR_BGR2GRAY)
    if gray.shape[0] < 24 or gray.shape[1] < 24:
        gray = cv2.resize(gray, (64, 64), interpolation=cv2.INTER_AREA)

    blur_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    if blur_var < BLUR_MIN:
        return True, "flou"

    gray_f = np.float32(gray)
    fshift = np.fft.fftshift(np.fft.fft2(gray_f))
    magnitude = np.abs(fshift)
    h, w = magnitude.shape
    cy, cx = h // 2, w // 2
    m = FFT_CENTER_MASK
    masked = magnitude.copy()
    masked[max(0, cy - m) : min(h, cy + m + 1), max(0, cx - m + 1)] = 0
    mean_val = float(masked.mean()) + 1e-6
    peak_ratio = float(masked.max()) / mean_val
    if peak_ratio > MOIRE_PEAK_RATIO:
        return True, "moiré écran"

    # Image très plate (photo figée sur écran OLED souvent nette mais peu de micro-texture)
    if blur_var < 140 and float(np.std(gray)) < 14:
        return True, "moiré écran"

    hsv = cv2.cvtColor(face_crop_bgr, cv2.COLOR_BGR2HSV)
    sat_mean = float(hsv[:, :, 1].mean())
    if sat_mean > 95 and blur_var < 200 and float(np.std(gray)) < 20:
        return True, "moiré écran"

    return False, "ok"


def lbp_score(face_crop_bgr: np.ndarray) -> float:
    if face_crop_bgr is None or face_crop_bgr.size == 0:
        return 0.0
    gray = cv2.cvtColor(face_crop_bgr, cv2.COLOR_BGR2GRAY)
    gray = cv2.resize(gray, (64, 64), interpolation=cv2.INTER_AREA)
    h, w = gray.shape
    lbp = np.zeros((h - 2, w - 2), dtype=np.uint8)
    for i in range(1, h - 1):
        for j in range(1, w - 1):
            c = gray[i, j]
            code = 0
            code |= (gray[i - 1, j - 1] >= c) << 7
            code |= (gray[i - 1, j] >= c) << 6
            code |= (gray[i - 1, j + 1] >= c) << 5
            code |= (gray[i, j + 1] >= c) << 4
            code |= (gray[i + 1, j + 1] >= c) << 3
            code |= (gray[i + 1, j] >= c) << 2
            code |= (gray[i + 1, j - 1] >= c) << 1
            code |= (gray[i, j - 1] >= c) << 0
            lbp[i - 1, j - 1] = code
    hist, _ = np.histogram(lbp.ravel(), bins=256, range=(0, 256))
    hist = hist.astype(np.float64)
    hist /= hist.sum() + 1e-12
    return float(-np.sum(hist * np.log2(hist + 1e-12)))


def _reason_label(step: str, detail: str) -> str:
    if step == "antispoof":
        return "photo détectée"
    if step == "screen":
        if "moiré" in detail or "écran" in detail:
            return "moiré écran"
        return detail if detail in ("flou", "moiré écran") else "photo détectée"
    if step == "lbp":
        return "photo détectée"
    return "photo détectée"


def process_frame_with_liveness(
    frame_bgr: np.ndarray,
    faces: list[Any],
    *,
    draw: bool = False,
    antispoof_enabled: bool = True,
) -> tuple[np.ndarray, list[Any], list[dict]]:
    """
    Early exit : ① antispoof ② is_screen_photo ③ LBP (si antispoof absent).
    """
    valid_faces: list[Any] = []
    rejected: list[dict] = []

    for face in faces:
        bbox = getattr(face, "bbox", None)
        if bbox is None:
            continue
        bbox_list = bbox.astype(float).tolist()

        if antispoof_enabled:
            score = float(getattr(face, "antispoof_score", 1.0))
            if score < ANTISPOOF_THRESHOLD:
                reason = "photo détectée"
                rejected.append({**spoof_payload(reason, bbox_list), "step": "antispoof"})
                continue

        crop = _crop_face_bgr(frame_bgr, bbox)
        if crop is None:
            rejected.append({**spoof_payload("flou", bbox_list), "step": "crop"})
            continue

        is_screen, screen_msg = is_screen_photo(crop)
        if is_screen:
            reason = _reason_label("screen", screen_msg)
            rejected.append({**spoof_payload(reason, bbox_list), "step": "screen"})
            continue

        if not antispoof_enabled:
            if lbp_score(crop) < LBP_ENTROPY_MIN:
                rejected.append({**spoof_payload("photo détectée", bbox_list), "step": "lbp"})
                continue

        valid_faces.append(face)

    return frame_bgr, valid_faces, rejected
