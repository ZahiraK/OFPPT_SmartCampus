"""Moteur InsightFace — embeddings + vivacité."""

from __future__ import annotations

import logging
from typing import Any

import cv2
import numpy as np

from services.liveness import process_frame_with_liveness

logger = logging.getLogger(__name__)

_model: Any = None
_antispoof_enabled = False


def _load_model() -> Any:
    global _model, _antispoof_enabled
    if _model is not None:
        return _model

    try:
        from insightface.app import FaceAnalysis

        modules = ["detection", "recognition", "antispoof"]
        try:
            app = FaceAnalysis(name="buffalo_l", allowed_modules=modules)
            _antispoof_enabled = True
            logger.info("InsightFace chargé avec module antispoof")
        except Exception as e:
            logger.warning(
                "Module antispoof indisponible (%s) — moiré + LBP actifs, pas de antispoof_score",
                e,
            )
            app = FaceAnalysis(name="buffalo_l", allowed_modules=["detection", "recognition"])
            _antispoof_enabled = False

        app.prepare(ctx_id=-1, det_size=(640, 640))
        _model = app
    except Exception as e:
        logger.warning("InsightFace indisponible (%s) — mode mock", e)
        _model = "mock"
        _antispoof_enabled = False

    return _model


def decode_image(data: bytes) -> np.ndarray:
    arr = np.frombuffer(data, dtype=np.uint8)
    bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if bgr is None:
        raise ValueError("Image invalide")
    return cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)


def _face_to_dict(face: Any, *, liveness_passed: bool = True) -> dict:
    bbox = face.bbox.astype(float).tolist()
    emb = getattr(face, "normed_embedding", None) or getattr(face, "embedding", None)
    if emb is None:
        raise ValueError("Pas d'embedding")
    embedding = (emb / (np.linalg.norm(emb) + 1e-8)).astype(float).tolist()
    return {
        "bbox": bbox,
        "embedding": embedding,
        "det_score": float(getattr(face, "det_score", 0.9)),
        "antispoof_score": float(getattr(face, "antispoof_score", 1.0)),
        "liveness_passed": liveness_passed,
    }


def _mock_faces(rgb: np.ndarray) -> list[dict]:
    h, w = rgb.shape[:2]
    cx, cy = w * 0.5, h * 0.45
    bw, bh = w * 0.28, h * 0.38
    x1, y1 = int(cx - bw / 2), int(cy - bh / 2)
    x2, y2 = int(cx + bw / 2), int(cy + bh / 2)
    rng = np.random.default_rng(42)
    emb = rng.standard_normal(512)
    emb = (emb / np.linalg.norm(emb)).tolist()
    return [
        {
            "bbox": [float(x1), float(y1), float(x2), float(y2)],
            "embedding": emb,
            "det_score": 0.92,
            "antispoof_score": 1.0,
            "liveness_passed": True,
        }
    ]


def detect_faces_with_liveness(
    rgb: np.ndarray, *, draw: bool = False
) -> tuple[list[dict], list[dict]]:
    """
    Détecte les visages, applique la vivacité, retourne (valid_faces_dict, rejected).
    """
    model = _load_model()
    if model == "mock":
        return _mock_faces(rgb), []

    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    raw_faces = model.get(bgr)
    if not raw_faces:
        return [], []

    _, valid_faces, rejected = process_frame_with_liveness(
        bgr,
        raw_faces,
        draw=draw,
        antispoof_enabled=_antispoof_enabled,
    )

    valid = [_face_to_dict(f) for f in valid_faces]
    return valid, rejected


def extract_faces(rgb: np.ndarray) -> list[dict]:
    """Un seul visage valide (vivacité OK) — pour /embed."""
    valid, rejected = detect_faces_with_liveness(rgb)
    if rejected and not valid:
        r = rejected[0]
        raise ValueError(r.get("reason", "vivacité échouée"))
    if len(valid) == 0:
        return []
    return valid


def extract_faces_multi(rgb: np.ndarray) -> tuple[list[dict], list[dict]]:
    """Tous les visages — valides + rejetés (pour /recognize)."""
    return detect_faces_with_liveness(rgb)


def match_embedding(
    embedding: list[float],
    candidates: list[dict],
    threshold: float = 0.5,
) -> dict | None:
    if not candidates:
        return None

    q = np.array(embedding, dtype=np.float32)
    q = q / (np.linalg.norm(q) + 1e-8)

    best = None
    best_sim = -1.0
    second_sim = -1.0

    for c in candidates:
        emb = c.get("embedding")
        if not emb:
            continue
        v = np.array(emb, dtype=np.float32)
        v = v / (np.linalg.norm(v) + 1e-8)
        sim = float(np.dot(q, v))
        if sim > best_sim:
            second_sim = best_sim
            best_sim = sim
            best = c
        elif sim > second_sim:
            second_sim = sim

    if best is None or best_sim < threshold:
        return None
    if second_sim >= 0 and (best_sim - second_sim) < 0.06:
        return None

    return {
        "studentId": best["studentId"],
        "name": best.get("name"),
        "confidence": min(0.99, 0.75 + (best_sim - threshold) / max(1 - threshold, 0.01) * 0.24),
        "similarity": best_sim,
    }
