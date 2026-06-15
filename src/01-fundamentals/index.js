'use strict';

/**
 * Runs every fundamentals demo in sequence.
 * Try it:  npm run demo:fundamentals
 */

const events = require('./events');
const streams = require('./streams');
const filesystem = require('./filesystem');
const asyncPatterns = require('./async-patterns');
const cryptoDemo = require('./crypto');
const buffers = require('./buffers');
const eventLoop = require('./event-loop');

async function main() {
  console.log('╔══════════════════════════════════════════╗');
  console.log('║   NODE-360 · 01 FUNDAMENTALS               ║');
  console.log('╚══════════════════════════════════════════╝');

  // Synchronous-ish demos first.
  buffers.run();
  cryptoDemo.run();

  // Then the async ones, awaited so output stays ordered.
  await events.run();
  await streams.run();
  await filesystem.run();
  await asyncPatterns.run();
  await eventLoop.run();

  // Demonstrate CommonJS importing an ES module via dynamic import().
  const esm = await import('./esm-example.mjs');
  console.log('\n=== MODULE INTEROP ===');
  console.log('  ' + esm.describe());

  console.log('\n✅ fundamentals complete\n');
}

if (require.main === module) {
  main().catch((err) => {
    console.error('fundamentals failed:', err);
    process.exit(1);
  });
}

module.exports = { main };
