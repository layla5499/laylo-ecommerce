// Development runner: starts the API and restarts it only when a file in src/ really changes.
//
// Why not `node --watch`? On Windows - especially inside OneDrive-synced folders - file-system
// watchers fire constantly for metadata-only events (sync touches, attribute changes, writes to
// node_modules), which made the API restart hundreds of times and drop requests. Here every event
// is checked against a content hash, so only genuine source edits trigger a restart.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');
const entry = path.join(srcDir, 'server.js');
const watched = /\.(js|mjs|cjs|json)$/;

const hashes = new Map();
const hashOf = (file) => {
  try {
    return createHash('sha1').update(fs.readFileSync(file)).digest('hex');
  } catch {
    return null; // deleted or temporarily locked
  }
};
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (watched.test(e.name)) hashes.set(p, hashOf(p));
  }
};
walk(srcDir);

let child = null;
let restarting = false;
function start() {
  child = spawn(process.execPath, [entry], { cwd: root, stdio: 'inherit', env: process.env });
  child.on('exit', (code, signal) => {
    const wasRestart = restarting;
    child = null;
    if (wasRestart) {
      restarting = false;
      start();
    } else if (signal !== 'SIGTERM' && signal !== 'SIGINT') {
      console.log(`[dev] API exited (code ${code}). Waiting for a file change to restart...`);
    }
  });
}

function restart(changed) {
  console.log(`[dev] ${path.relative(root, changed)} changed - restarting API`);
  if (child) {
    restarting = true; // the exit handler starts the new process once the old one has released the port
    child.kill();
  } else {
    start();
  }
}

let timer = null;
const changedFiles = new Set();
fs.watch(srcDir, { recursive: true }, (_event, name) => {
  if (!name || !watched.test(name)) return;
  changedFiles.add(path.join(srcDir, name));
  clearTimeout(timer);
  timer = setTimeout(() => {
    let real = null;
    for (const f of changedFiles) {
      const h = hashOf(f);
      if (h !== hashes.get(f)) {
        hashes.set(f, h);
        real = f;
      }
    }
    changedFiles.clear();
    if (real) restart(real);
  }, 250);
});

const stop = () => {
  if (child) child.kill();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

console.log('[dev] Watching backend/src for changes');
start();
