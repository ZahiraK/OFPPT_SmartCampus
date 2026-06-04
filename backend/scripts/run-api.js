import { spawn } from 'child_process';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, FACE_API_MOCK: '1' };

const tries = ['py', 'python', 'python3'];

function run(cmd) {
  console.log(`> ${cmd} -m uvicorn main:app --reload --port 8000`);
  const p = spawn(cmd, ['-m', 'uvicorn', 'main:app', '--reload', '--port', '8000'], {
    cwd: root,
    env,
    stdio: 'inherit',
    shell: true,
  });
  p.on('error', () => {});
  p.on('exit', (code) => {
    if (code !== 0 && code !== null) process.exit(code);
  });
}

for (const cmd of tries) {
  try {
    const check = spawn(cmd, ['--version'], { shell: true, stdio: 'ignore' });
    check.on('exit', (c) => {
      if (c === 0) run(cmd);
    });
    break;
  } catch {
    /* next */
  }
}

if (!existsSync(join(root, 'main.py'))) {
  console.error('main.py introuvable dans backend/');
  process.exit(1);
}
