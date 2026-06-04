"""API reconnaissance faciale — InsightFace ArcFace 512-dim."""

from __future__ import annotations

import base64
import re

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from services.face_engine import decode_image, extract_faces, match_embedding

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
    from services.face_engine import _load_model

    model = _load_model()
    return {"status": "ok", "engine": "mock" if model == "mock" else "insightface"}


@app.post("/api/face/embed")
async def embed_face(body: Base64ImageBody):
    rgb = decode_image(_parse_base64(body.image))
    faces = extract_faces(rgb)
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
    faces = extract_faces(rgb)
    return {
        "faces": [
            {"bbox": f["bbox"], "embedding": f["embedding"], "detScore": f.get("det_score", 0.9)}
            for f in faces
        ]
    }


@app.post("/api/face/match")
async def match_face(req: MatchRequest):
    result = match_embedding(req.embedding, [c.model_dump() for c in req.candidates], req.threshold)
    return {"match": result}
