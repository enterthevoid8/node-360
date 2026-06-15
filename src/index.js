'use strict';

/**
 * Interactive menu — a single entry point to explore every module.
 * Run:  npm run menu     (or: node src/index.js)
 *
 * Demonstrates reading from stdin (readline) and dynamically requiring modules.
 */

const readline = require('node:readline');

const MENU = [
  { key: '1', label: 'Fundamentals (events, streams, async, crypto, buffers…)', run: () => require('./01-fundamentals').main() },
  { key: '2', label: 'Design patterns', run: async () => require('./02-patterns').run() },
  { key: '3', label: 'Advanced · worker threads', run: () => runChild('./05-advanced/worker-threads.js') },
  { key: '4', label: 'Advanced · child processes', run: () => require('./05-advanced/child-process').main() },
  { key: '5', label: 'Print how to start the API server', run: async () => printApi() },
  { key: '6', label: 'Print how to start the realtime chat', run: async () => printRealtime() },
];

function runChild(rel) {
  // worker-threads spawns itself via __filename, so run it as a fresh process.
  const { spawnSync } = require('node:child_process');
  const path = require('node:path');
  spawnSync(process.execPath, [path.join(__dirname, rel)], { stdio: 'inherit' });
}

function printApi() {
  console.log('\n  Start the REST API with:   npm start');
  console.log('  Then open:                 http://localhost:3000');
  console.log('  Demo login:                demo@node360.dev / password123\n');
}

function printRealtime() {
  console.log('\n  Start the chat server with: npm run demo:realtime');
  console.log('  Then open two browser tabs: http://localhost:3002\n');
}

async function main() {
  console.log('\n╔════════════════════════════════════════════╗');
  console.log('║              NODE-360 · MENU                 ║');
  console.log('╚════════════════════════════════════════════╝');
  for (const item of MENU) console.log(`  ${item.key}) ${item.label}`);
  console.log('  q) quit');

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => new Promise((res) => rl.question(q, res));

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const choice = (await ask('\n  choose > ')).trim().toLowerCase();
    if (choice === 'q' || choice === '') break;
    const item = MENU.find((m) => m.key === choice);
    if (!item) {
      console.log('  unknown option');
      continue;
    }
    try {
      await item.run();
    } catch (err) {
      console.error('  error:', err.message);
    }
  }
  rl.close();
  console.log('  bye 👋');
}

if (require.main === module) main();

module.exports = { main };
