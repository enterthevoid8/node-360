# 01 · Fundamentals

Core Node.js building blocks. Every file runs on its own (`node events.js`) or
all together via `npm run demo:fundamentals`.

| File | Concept |
|------|---------|
| `events.js` | `EventEmitter`: `.on`/`.once`/`.emit`, subclassing, the `error` event |
| `streams.js` | Readable/Writable/Transform, `pipeline()`, backpressure |
| `filesystem.js` | sync vs callback vs promise IO, `promisify` |
| `async-patterns.js` | callbacks→promises→async/await, `Promise.all/race/allSettled/any`, concurrency limiting |
| `crypto.js` | hashing, HMAC, secure random, scrypt password hashing, AES-256-GCM |
| `buffers.js` | binary data, encodings (hex/base64), byte offsets |
| `event-loop.js` | execution order: nextTick → microtask → setImmediate → setTimeout |
| `esm-example.mjs` | ES Modules vs CommonJS, dynamic `import()` interop |
