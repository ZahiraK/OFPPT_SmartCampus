"""API reconnaissance faciale — InsightFace ArcFace 512-dim."""

from __future__ import annotations

import base64
import re

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from services.face_engine import decode_image, extract_faces, extract_faces_multi, match_embedding

app = FastAPI(title="CMC SmartCampus Face API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Base64ImageBody(BaseModel):
    image: str


class MatchCandidate(BaseModel):
    studentId: str
    name: str | None = None
    embedding: list[float]


class MatchRequest(BaseModel):
    embedding: list[float]
    candidates: list[MatchCandidate]
    threshold: float = 0.5


def _parse_base64(data: str) -> bytes:
    raw = data.strip()
    if raw.startswith("data:"):
        m = re.match(r"data:image/[^;]+;base64,(.+)", raw, re.DOTALL)
        if not m:
            raise HTTPException(400, "Invalid data URL")
        raw = m.group(1)
    return base64.b64decode(raw)


@app.get("/health")
def health():
    from services import face_engine as fe

    model = fe._load_model()
    engine = "mock" if model == "mock" else "insightface"
    return {
        "status": "ok",
        "engine": engine,
        "liveness": engine == "insightface",
        "antispoof": fe._antispoof_enabled if engine == "insightface" else False,
    }


@app.post("/api/face/embed")
async def embed_face(body: Base64ImageBody):
    rgb = decode_image(_parse_base64(body.image))
    try:
        faces = extract_faces(rgb)
    except ValueError as e:
        raise HTTPException(
            422,
            detail={"code": "LIVENESS_FAILED", "message": str(e)},
        ) from e
    if len(faces) == 0:
        raise HTTPException(422, detail={"code": "NO_FACE", "message": "Aucun visage détecté"})
    if len(faces) > 1:
        raise HTTPException(
            422,
            detail={"code": "MULTIPLE_FACES", "message": "Un seul visage requis", "faceCount": len(faces)},
        )
    f = faces[0]
    return {"embedding": f["embedding"], "bbox": f["bbox"], "detScore": f.get("det_score", 0.9)}


@app.post("/api/face/recognize")
async def recognize(body: Base64ImageBody):
    rgb = decode_image(_parse_base64(body.image))
    valid, rejected = extract_faces_multi(rgb)

    rejected_out = [
        {
            "status": "spoof",
            "reason": r.get("reason", "photo détectée"),
            "message": r.get("message", "Visage non réel — présentez votre vrai visage"),
            "bbox": r.get("bbox"),
            "step": r.get("step", ""),
        }
        for r in rejected
    ]

    if rejected_out and not valid:
        primary = rejected_out[0]
        return {
            "status": "spoof",
            "reason": primary["reason"],
            "message": primary["message"],
            "faces": [],
            "rejected": rejected_out,
        }

    return {
        "status": "ok" if valid else "no_face",
        "faces": [
            {
                "status": "ok",
                "bbox": f["bbox"],
                "embedding": f["embedding"],
                "detScore": f.get("det_score", 0.9),
                "antispoofScore": f.get("antispoof_score", 1.0),
                "livenessPassed": f.get("liveness_passed", True),
            }
            for f in valid
        ],
        "rejected": rejected_out,
    }


@app.post("/api/face/match")
async def match_face(req: MatchRequest):
    result = match_embedding(req.embedding, [c.model_dump() for c in req.candidates], req.threshold)
    return {"match": result}
