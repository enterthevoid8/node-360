'use strict';

/**
 * BUFFERS — Node's fixed-length view of raw binary data.
 *
 * Before typed arrays existed in JS, Node invented Buffer to handle bytes
 * (file contents, network packets, image data). A Buffer is a subclass of
 * Uint8Array, so everything you know about typed arrays applies too.
 */

function run() {
  console.log('\n=== BUFFERS ===');

  // 1) Create buffers a few ways.
  const fromStr = Buffer.from('Café', 'utf8'); // multi-byte: é is 2 bytes
  console.log(`  "Café" is ${fromStr.length} bytes (not 4 chars!)`);

  // 2) Encodings: the same bytes, viewed differently.
  console.log(`  hex    = ${fromStr.toString('hex')}`);
  console.log(`  base64 = ${fromStr.toString('base64')}`);

  // 3) Allocate and write at byte offsets (binary protocols live here).
  const buf = Buffer.alloc(4); // zero-filled, safe
  buf.writeUInt16BE(0xabcd, 0); // big-endian 16-bit at offset 0
  buf.writeUInt16LE(0x1234, 2); // little-endian 16-bit at offset 2
  console.log(`  manual bytes = ${buf.toString('hex')}`);
  console.log(`  read BE@0 = 0x${buf.readUInt16BE(0).toString(16)}`);

  // 4) Concatenation — joining chunks (exactly what streams accumulate).
  const joined = Buffer.concat([Buffer.from('foo'), Buffer.from('-'), Buffer.from('bar')]);
  console.log(`  concat = "${joined.toString()}"`);

  // 5) Buffers are Uint8Arrays, so typed-array methods work.
  const slice = joined.subarray(0, 3);
  console.log(`  subarray view = "${slice.toString()}" (shares memory, no copy)`);
}

module.exports = { run };

if (require.main === module) run();
