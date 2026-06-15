'use strict';

/**
 * FILESYSTEM — the three flavors of every fs operation.
 *
 * Node exposes file IO in three styles:
 *   1. Synchronous   (fs.readFileSync)        — blocks the event loop; fine
 *      at startup, dangerous inside request handlers.
 *   2. Callback       (fs.readFile)            — the classic async style.
 *   3. Promise         (fs.promises.readFile)  — modern, works with await.
 *
 * This module writes to a temp directory and cleans up after itself.
 */

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { promisify } = require('node:util');

async function run() {
  console.log('\n=== FILESYSTEM ===');

  // Make a unique temp directory so we never clobber real files.
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'node360-'));
  const file = path.join(dir, 'demo.txt');

  // 1) Synchronous write (blocks until done). Good for setup scripts.
  fs.writeFileSync(file, 'line one\n');
  console.log('  [sync]     wrote file');

  // 2) Callback-style append, wrapped in a Promise so we can await it.
  await new Promise((resolve, reject) => {
    fs.appendFile(file, 'line two\n', (err) => (err ? reject(err) : resolve()));
  });
  console.log('  [callback] appended');

  // 3) promisify(): turn a callback API into a promise-returning one.
  //    (Most fs functions already have a promise version; this shows the tool.)
  const statAsync = promisify(fs.stat);
  const stats = await statAsync(file);
  console.log(`  [promisify] file size: ${stats.size} bytes`);

  // 4) Promise API + await for the cleanest reads.
  const content = await fsp.readFile(file, 'utf8');
  console.log(`  [promises]  read ${content.split('\n').filter(Boolean).length} lines`);

  // 5) Directory listing.
  const entries = await fsp.readdir(dir);
  console.log(`  [promises]  dir contains: ${entries.join(', ')}`);

  // Clean up.
  await fsp.rm(dir, { recursive: true, force: true });
  console.log('  [cleanup]  removed temp dir');
}

module.exports = { run };

if (require.main === module) run();
