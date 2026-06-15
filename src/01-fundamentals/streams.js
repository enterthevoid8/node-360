'use strict';

/**
 * STREAMS — process data in chunks instead of loading it all into memory.
 *
 * Streams are how Node handles data that is large or arrives over time:
 * files, HTTP bodies, sockets, compression, etc. The four types are
 * Readable, Writable, Duplex, and Transform. `pipeline()` connects them and
 * handles errors + cleanup correctly (prefer it over manual .pipe()).
 */

const { Readable, Writable, Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');

async function run() {
  console.log('\n=== STREAMS ===');

  // 1) A Readable source produced from an array (object mode off).
  const source = Readable.from(['hello ', 'streaming ', 'world\n']);

  // 2) A Transform that upper-cases each chunk as it passes through.
  const upper = new Transform({
    transform(chunk, _encoding, callback) {
      // chunk is a Buffer; convert, transform, push downstream.
      callback(null, chunk.toString().toUpperCase());
    },
  });

  // 3) A custom Writable sink that collects output.
  let collected = '';
  const sink = new Writable({
    write(chunk, _encoding, callback) {
      collected += chunk.toString();
      callback();
    },
  });

  // pipeline wires source -> transform -> sink, propagating errors and
  // destroying every stream on failure. await resolves when fully drained.
  await pipeline(source, upper, sink);
  process.stdout.write('  piped result: ' + collected);

  // 4) Backpressure illustration: a fast producer, a slow consumer.
  //    write() returns false when the internal buffer is full; respecting
  //    that return value is what prevents runaway memory use.
  const numbers = Readable.from(
    (function* () {
      for (let i = 1; i <= 5; i++) yield `${i}`;
    })()
  );

  let sum = 0;
  const adder = new Writable({
    write(chunk, _enc, cb) {
      sum += Number(chunk);
      // Simulate a slow write to show streaming proceeds chunk-by-chunk.
      setTimeout(cb, 10);
    },
  });

  await pipeline(numbers, adder);
  console.log(`  summed via stream: ${sum}`);
}

module.exports = { run };

if (require.main === module) run();
