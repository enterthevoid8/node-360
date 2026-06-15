'use strict';

/**
 * WORKER THREADS — true parallelism for CPU-bound work.
 *
 * Node's event loop is single-threaded. A heavy synchronous computation (image
 * processing, hashing, parsing) BLOCKS every other request while it runs.
 * Worker threads run JavaScript on separate threads with their own event loop,
 * so you can offload that work and keep the main thread responsive.
 *
 * This file is BOTH the main module and the worker: when run normally it spawns
 * workers; when launched as a worker it does the computation. We compare a
 * blocking single-threaded run against a parallel multi-worker run.
 *
 * Run:  npm run demo:workers
 *
 * (Use worker threads for CPU-bound work. For I/O-bound work — DB, network —
 * plain async is already concurrent and threads add no benefit.)
 */

const {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} = require('node:worker_threads');
const os = require('node:os');

/** A deliberately CPU-heavy function: count primes up to `max`. */
function countPrimes(max) {
  let count = 0;
  for (let n = 2; n <= max; n++) {
    let isPrime = true;
    for (let d = 2; d * d <= n; d++) {
      if (n % d === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) count++;
  }
  return count;
}

if (!isMainThread) {
  // ---- WORKER SIDE ----
  // Do the work and post the result back to the main thread.
  const result = countPrimes(workerData.max);
  parentPort.postMessage({ max: workerData.max, primes: result });
} else {
  // ---- MAIN SIDE ----
  // Spawn one task per available core so the parallel run can actually use the
  // hardware. On a single-core machine there's no parallelism to exploit, so
  // the demo reports that honestly rather than pretending to be faster.
  const cores = os.cpus().length;
  const TASKS = Array.from({ length: Math.max(cores, 2) }, () => 200_000);

  /** Run a single computation in a new worker thread. */
  function runWorker(max) {
    return new Promise((resolve, reject) => {
      const worker = new Worker(__filename, { workerData: { max } });
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', (code) => {
        if (code !== 0) reject(new Error(`worker exited with code ${code}`));
      });
    });
  }

  async function main() {
    console.log('\n=== WORKER THREADS ===');
    console.log(`  CPU cores available: ${os.cpus().length}`);

    // 1) Blocking baseline: do all tasks on the main thread, one after another.
    const t0 = Date.now();
    let blockingTotal = 0;
    for (const max of TASKS) blockingTotal += countPrimes(max);
    const blockingMs = Date.now() - t0;
    console.log(`  [blocking] ${blockingTotal} primes in ${blockingMs}ms (main thread frozen the whole time)`);

    // 2) Parallel: fan out to one worker per task, run simultaneously.
    const t1 = Date.now();
    const results = await Promise.all(TASKS.map(runWorker));
    const parallelMs = Date.now() - t1;
    const parallelTotal = results.reduce((s, r) => s + r.primes, 0);
    console.log(`  [parallel] ${parallelTotal} primes in ${parallelMs}ms across ${TASKS.length} workers`);

    const ratio = blockingMs / parallelMs;
    console.log(`  ratio: ${ratio.toFixed(2)}x`);
    if (cores >= 2) {
      console.log(
        `  -> with ${cores} cores the workers ran in parallel; the more cores, the bigger the win.`
      );
    } else {
      console.log(
        '  -> this machine reports a single core, so the workers had to share it: no parallel'
      );
      console.log(
        '     speedup is possible here (thread overhead even makes it slower). The real benefit'
      );
      console.log(
        '     still holds though — the main thread stayed responsive instead of freezing.'
      );
    }
  }

  main().catch((err) => {
    console.error('worker demo failed:', err);
    process.exit(1);
  });
}
