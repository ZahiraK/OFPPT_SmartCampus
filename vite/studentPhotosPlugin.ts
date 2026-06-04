import fs from 'fs';
import path from 'path';
import type { Plugin, ViteDevServer } from 'vite';

const VIRTUAL_ID = 'virtual:student-photos';
const RESOLVED_ID = '\0' + VIRTUAL_ID;
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

function scanPhotosDir(photosDir: string): Record<string, string> {
  const map: Record<string, string> = {};
  if (!fs.existsSync(photosDir)) return map;

  for (const file of fs.readdirSync(photosDir)) {
    const ext = path.extname(file).toLowerCase();
    if (!IMAGE_EXT.has(ext)) continue;
    const id = file.slice(0, -ext.length);
    if (!id || map[id]) continue;
    map[id] = `/photos/${file}`;
  }
  return map;
}

function copyPhotosToDist(photosDir: string, outDir: string) {
  if (!fs.existsSync(photosDir)) return;
  const target = path.join(outDir, 'photos');
  fs.mkdirSync(target, { recursive: true });
  for (const file of fs.readdirSync(photosDir)) {
    const ext = path.extname(file).toLowerCase();
    if (!IMAGE_EXT.has(ext)) continue;
    fs.copyFileSync(path.join(photosDir, file), path.join(target, file));
  }
}

function servePhotoFile(photosDir: string, reqUrl: string, res: import('http').ServerResponse) {
  const name = path.basename(decodeURIComponent(reqUrl.split('?')[0] ?? ''));
  if (!name || name.includes('..')) return false;

  const filePath = path.join(photosDir, name);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return false;

  const types: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
  };
  res.setHeader('Content-Type', types[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream');
  fs.createReadStream(filePath).pipe(res);
  return true;
}

export function studentPhotosPlugin(projectRoot: string): Plugin {
  const photosDir = path.join(projectRoot, 'photos');
  let photoMap: Record<string, string> = {};
  let buildOutDir = path.join(projectRoot, 'dist');

  const refresh = () => {
    photoMap = scanPhotosDir(photosDir);
  };

  return {
    name: 'student-photos',
    config() {
      refresh();
    },
    configResolved(config) {
      buildOutDir = path.resolve(config.root, config.build.outDir);
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      refresh();
      return `export const STUDENT_PHOTO_URLS = ${JSON.stringify(photoMap)};`;
    },
    configureServer(server: ViteDevServer) {
      refresh();
      server.watcher.add(photosDir);
      server.watcher.on('all', (event, file) => {
        if (!file.startsWith(photosDir)) return;
        refresh();
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.reloadModule(mod);
      });

      server.middlewares.use((req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith('/photos/')) return next();
        if (servePhotoFile(photosDir, url, res)) return;
        next();
      });
    },
    closeBundle() {
      copyPhotosToDist(photosDir, buildOutDir);
    },
  };
}
