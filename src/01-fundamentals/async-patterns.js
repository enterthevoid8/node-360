'use strict';

/**
 * ASYNC PATTERNS — from callbacks to async/await, and the Promise combinators.
 *
 * This is the single most important topic in Node. We show the evolution:
 *   callback hell -> promises -> async/await -> Promise.all/race/allSettled/any
 * plus correct error handling and controlled concurrency.
 */

/** A fake async task that resolves after `ms` with `value`, or rejects. */
function task(value, ms, shouldFail = false) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (shouldFail) reject(new Error(`task ${value} failed`));
      else resolve(value);
    }, ms);
  });
}

async function run() {
  console.log('\n=== ASYNC PATTERNS ===');

  // 1) Sequential awaits — each waits for the previous. Total ≈ 30+20+10 = 60ms.
  const seqStart = Date.now();
  const a = await task('A', 30);
  const b = await task('B', 20);
  const c = await task('C', 10);
  console.log(`  sequential -> [${a}, ${b}, ${c}] in ~${Date.now() - seqStart}ms`);

  // 2) Promise.all — run concurrently, resolve when ALL succeed. Total ≈ 30ms.
  //    Rejects immediately if ANY input rejects (fail-fast).
  const parStart = Date.now();
  const all = await Promise.all([task('A', 30), task('B', 20), task('C', 10)]);
  console.log(`  Promise.all -> [${all}] in ~${Date.now() - parStart}ms`);

  // 3) Promise.race — settles as soon as the FIRST promise settles.
  const fastest = await Promise.race([task('slow', 50), task('fast', 10)]);
  console.log(`  Promise.race -> "${fastest}" won`);

  // 4) Promise.allSettled — never short-circuits; reports every outcome.
  const settled = await Promise.allSettled([task('ok', 10), task('bad', 10, true)]);
  const summary = settled.map((s) => s.status).join(', ');
  console.log(`  Promise.allSettled -> [${summary}]`);

  // 5) Promise.any — resolves with the first FULFILLED value (ignores rejects).
  const any = await Promise.any([task('x', 20, true), task('y', 15)]);
  console.log(`  Promise.any -> "${any}"`);

  // 6) try/catch is how you handle rejections with async/await.
  try {
    await task('z', 5, true);
  } catch (err) {
    console.log(`  caught rejection -> ${err.message}`);
  }

  // 7) Controlled concurrency: process many items N-at-a-time. This pattern
  //    matters when you have 10,000 jobs but can only run, say, 3 in parallel.
  const items = Array.from({ length: 7 }, (_, i) => i + 1);
  const results = await mapWithConcurrency(items, 3, (n) => task(n * n, 10));
  console.log(`  concurrency-limited squares -> [${results}]`);
}

/** Run `worker` over `items`, at most `limit` promises in flight at once. */
async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function runner() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index], index);
    }
  }

  // Spin up `limit` runners that each pull from the shared cursor.
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, runner));
  return results;
}

module.exports = { run, mapWithConcurrency };

if (require.main === module) run();
