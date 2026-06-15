'use strict';

/**
 * THE EVENT LOOP — execution order of the things that confuse everyone.
 *
 * Node runs all synchronous code first, then drains queues in this order:
 *   1. process.nextTick queue   — highest priority, before other microtasks
 *   2. microtask queue           — resolved Promises / queueMicrotask
 *   3. macrotask phases          — timers (setTimeout) ... check (setImmediate)
 *
 * So the canonical order of the four async callbacks below is:
 *   nextTick -> promise -> setImmediate -> setTimeout
 *
 * (setImmediate reliably beats a 0ms timer only when scheduled from inside an
 * I/O callback; at the top level their order can vary, which is exactly why
 * we resolve this demo from the LAST callback rather than guessing.)
 */

function run() {
  console.log('\n=== EVENT LOOP ORDERING ===');

  return new Promise((resolve) => {
    const order = [];

    order.push('sync #1');

    // Schedule one of each async source.
    setTimeout(() => order.push('setTimeout(0)'), 0);
    setImmediate(() => order.push('setImmediate'));
    Promise.resolve().then(() => order.push('promise microtask'));
    process.nextTick(() => order.push('process.nextTick'));

    order.push('sync #2 (after scheduling)');

    // Resolve only after a longer timer, by which point every queue above has
    // certainly drained — so `order` reflects the true execution sequence.
    setTimeout(() => {
      console.log('  ' + order.map((s, i) => `${i + 1}. ${s}`).join('\n  '));
      resolve();
    }, 20);
  });
}

module.exports = { run };

if (require.main === module) run();
