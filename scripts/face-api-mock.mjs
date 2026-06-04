/**
 * API visage mock (port 8000) — détecte jusqu'à 2 visages (gauche / droite).
 */
import http from 'node:http';
import { createHash } from 'node:crypto';

const PORT = Number(process.env.FACE_API_PORT || 8000);

function mockEmbedding(buf) {
  const h = createHash('sha256').update(buf.subarray(0, Math.min(buf.length, 8192))).digest();
  const v = new Array(512);
  let sum = 0;
  for (let i = 0; i < 512; i++) {
    const b = h[i % 32];
    v[i] = ((b / 255) * 2 - 1) * Math.sin(i * 0.17 + b);
    sum += v[i] * v[i];
  }
  const n = Math.sqrt(sum) || 1;
  return v.map((x) => x / n);
}

function parseImageBuffer(body) {
  let raw = String(body.image || '').trim();
  const m = raw.match(/^data:image\/[^;]+;base64,([\s\S]+)$/i);
  if (m) raw = m[1];
  return Buffer.from(raw, 'base64');
}

function jpegSize(buf) {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker === 0xc0 || marker === 0xc2 || marker === 0xc1) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return { w: 640, h: 480 };
}

/** Boîte visage centrée sur un point (cx, cy) en ratio 0..1 */
function faceBoxAt(w, h, cx, cy) {
  const bw = w * 0.26;
  const bh = h * 0.42;
  const x1 = Math.max(0, Math.round(cx * w - bw / 2));
  const y1 = Math.max(0, Math.round(cy * h - bh / 2));
  return [x1, y1, Math.min(w, Math.round(x1 + bw)), Math.min(h, Math.round(y1 + bh))];
}

/** Jusqu'à 2 visages : moitié gauche et moitié droite de l'image */
function extractFaces(imgBuf) {
  const { w, h } = jpegSize(imgBuf);
  const half = Math.floor(imgBuf.length / 2);
  return [
    {
      bbox: faceBoxAt(w, h, 0.32, 0.48),
      embedding: mockEmbedding(imgBuf.subarray(0, half)),
      detScore: 0.95,
    },
    {
      bbox: faceBoxAt(w, h, 0.68, 0.48),
      embedding: mockEmbedding(imgBuf.subarray(half)),
      detScore: 0.93,
    },
  ];
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function send(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = req.url?.split('?')[0] ?? '';

  if (req.method === 'GET' && url === '/health') {
    send(res, 200, { status: 'ok', engine: 'mock-node' });
    return;
  }

  if (req.method === 'POST' && url.startsWith('/api/face')) {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw);
      const img = parseImageBuffer(body);
      const faces = extractFaces(img);

      if (url === '/api/face/recognize') {
        send(res, 200, {
          faces: faces.map((f) => ({
            bbox: f.bbox,
            embedding: f.embedding,
            detScore: f.detScore,
          })),
        });
        return;
      }

      if (url === '/api/face/embed') {
        const f = faces[0];
        send(res, 200, { embedding: f.embedding, bbox: f.bbox, detScore: f.detScore });
        return;
      }
    } catch (e) {
      send(res, 400, { detail: String(e) });
      return;
    }
  }

  send(res, 404, { error: 'not found' });
});

server.listen(PORT, () => {
  console.log(`Face API (mock Node, 2 visages) → http://localhost:${PORT}`);
});
