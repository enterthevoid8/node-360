'use strict';

/**
 * CHILD PROCESSES — run other programs and scripts from Node.
 *
 * Three main APIs:
 *   - spawn:  stream a command's output (best for large/continuous output)
 *   - exec:   buffer a command's output into a string (convenient, size-limited)
 *   - fork:   spawn another Node script with a built-in IPC channel for messages
 *
 * Run:  npm run demo:child
 */

const { spawn, exec, fork } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');
const fs = require('node:fs');

const execAsync = promisify(exec);

async function main() {
  console.log('\n=== CHILD PROCESSES ===');

  // 1) exec — run a shell command, get its buffered stdout back.
  const { stdout } = await execAsync('node --version');
  console.log(`  [exec]  node version is ${stdout.trim()}`);

  // 2) spawn — stream output line by line (no buffer limit). We echo a string.
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['-e', "process.stdout.write('streamed from child\\n')"]);
    child.stdout.on('data', (chunk) => process.stdout.write('  [spawn] ' + chunk.toString()));
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`exit ${code}`))));
  });

  // 3) fork — spawn a child Node script and talk to it over IPC (send/on).
  //    We write a tiny worker script to a temp file, then message it.
  const workerPath = path.join(__dirname, '.fork-worker.tmp.js');
  fs.writeFileSync(
    workerPath,
    `process.on('message', (m) => { process.send({ doubled: m.n * 2 }); process.exit(0); });`
  );

  await new Promise((resolve, reject) => {
    const child = fork(workerPath);
    child.on('message', (msg) => {
      console.log(`  [fork]  child computed 21 * 2 = ${msg.doubled}`);
      resolve();
    });
    child.on('error', reject);
    child.send({ n: 21 });
  });

  fs.rmSync(workerPath, { force: true });
  console.log('  done');
}

if (require.main === module) {
  main().catch((err) => {
    console.error('child-process demo failed:', err);
    process.exit(1);
  });
}

module.exports = { main };
