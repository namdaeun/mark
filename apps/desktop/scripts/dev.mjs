import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { setTimeout } from 'node:timers/promises';
const require = createRequire(import.meta.url);
const vite = spawn(
  process.execPath,
  [
    path.join(path.dirname(require.resolve('vite/package.json')), 'bin/vite.js'),
    '--host',
    '127.0.0.1',
    '--port',
    '5180',
    '--strictPort',
  ],
  { stdio: 'inherit' },
);
let desktop;
let stopped = false;
function stop(code = 0) {
  if (stopped) return;
  stopped = true;
  vite.kill();
  desktop?.kill();
  process.exitCode = code;
}
vite.on('exit', code => stop(code ?? 1));
vite.on('error', error => {
  console.error(error);
  stop(1);
});
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
try {
  let ready = false;
  for (let i = 0; i < 100 && !stopped; i++) {
    try {
      ready = (await fetch('http://127.0.0.1:5180', { signal: AbortSignal.timeout(500) })).ok;
    } catch {}
    if (ready) break;
    await setTimeout(100);
  }
  if (!ready || stopped) throw new Error('개발 서버를 시작할 수 없습니다.');
  const environment = { ...process.env, MARK_DEV: '1' };
  delete environment.ELECTRON_RUN_AS_NODE;
  desktop = spawn(require('electron'), ['.'], { stdio: 'inherit', env: environment });
  desktop.on('exit', code => stop(code ?? 0));
  desktop.on('error', error => {
    console.error(error);
    stop(1);
  });
} catch (error) {
  console.error(error.message);
  stop(1);
}
