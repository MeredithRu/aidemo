import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(serverDir, '..');
const nodeExecutable = process.execPath;
const viteEntry = resolve(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js');

function cleanWindowsEnv(env) {
  if (process.platform !== 'win32') {
    return env;
  }

  const cleaned = {};

  for (const [key, value] of Object.entries(env)) {
    const existingKey = Object.keys(cleaned).find(
      (candidate) => candidate.toLowerCase() === key.toLowerCase(),
    );

    if (existingKey) {
      cleaned[existingKey] = value;
    } else {
      cleaned[key] = value;
    }
  }

  return cleaned;
}

const childOptions = {
  cwd: projectRoot,
  env: cleanWindowsEnv(process.env),
  stdio: 'inherit',
};

const processes = [
  spawn(nodeExecutable, ['server/index.js'], childOptions),
  spawn(nodeExecutable, [viteEntry], childOptions),
];

function shutdown() {
  for (const child of processes) {
    if (!child.killed) {
      child.kill();
    }
  }
}

process.on('SIGINT', () => {
  shutdown();
  process.exit(0);
});

process.on('SIGTERM', () => {
  shutdown();
  process.exit(0);
});

for (const child of processes) {
  child.on('error', (error) => {
    console.error(error);
    shutdown();
    process.exit(1);
  });

  child.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown();
      process.exit(code);
    }
  });
}
