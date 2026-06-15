# 05 · Advanced Concurrency

- `worker-threads.js` — offload CPU-bound work to threads (`npm run demo:workers`)
- `cluster.js` — scale one HTTP server across CPU cores (`npm run demo:cluster`)
- `child-process.js` — `spawn` / `exec` / `fork` with IPC (`npm run demo:child`)

Worker threads = CPU-bound parallelism. Cluster = multi-core HTTP. Child
processes = run other programs/scripts. For I/O-bound work, plain async is
already concurrent — none of these are needed.
