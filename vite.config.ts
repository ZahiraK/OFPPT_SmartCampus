import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { studentPhotosPlugin } from './vite/studentPhotosPlugin';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const faceApiEntry = path.join(
  rootDir,
  'node_modules/@vladmandic/face-api/dist/face-api.esm.js'
);

export default defineConfig({
  plugins: [react(), studentPhotosPlugin(rootDir)],
  optimizeDeps: {
    include: [
      '@vladmandic/face-api',
      '@tensorflow/tfjs',
      '@tensorflow/tfjs-backend-webgl',
    ],
  },
  resolve: {
    alias: {
      '@': path.join(rootDir, 'src'),
      '@vladmandic/face-api': faceApiEntry,
    },
  },
  server: {
    proxy: {
      '/api/face': { target: 'http://localhost:8000', changeOrigin: true },
    },
  },
});
