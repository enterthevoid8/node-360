'use strict';

/**
 * CLUSTER — scale an HTTP server across all CPU cores.
 *
 * One Node process uses one core. The cluster module forks multiple worker
 * processes that SHARE the same listening port (the OS load-balances incoming
 * connections across them). This is how you use a whole machine, and how tools
 * like PM2 work under the hood.
 *
 * Run:  npm run demo:cluster      then in another terminal:
 *       curl http://localhost:3003   (repeat — note the PID rotates)
 *
 * Each worker is a full, independent process with its own memory and event
 * loop. If one crashes, the primary forks a replacement — built-in resilience.
 */

const cluster = require('node:cluster');
const http = require('node:http');
const os = require('node:os');

const PORT = Number(process.env.CLUSTER_PORT || 3003);
const WORKERS = Math.min(os.cpus().length, 4); // cap for a tidy demo

if (cluster.isPrimary) {
  console.log(`\n=== CLUSTER ===`);
  console.log(`  primary ${process.pid} starting ${WORKERS} workers`);

  for (let i = 0; i < WORKERS; i++) cluster.fork();

  cluster.on('online', (worker) => {
    console.log(`  worker ${worker.process.pid} online`);
  });

  // Resilience: if a worker dies, replace it.
  cluster.on('exit', (worker, code, signal) => {
    console.log(`  worker ${worker.process.pid} died (${signal || code}); forking a replacement`);
    cluster.fork();
  });

  console.log(`  try:  curl http://localhost:${PORT}   (PID rotates across workers)`);
} else {
  // Every worker runs this. They all listen on the same port; the OS
  // distributes connections among them.
  http
    .createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ handledBy: process.pid, url: req.url }));
    })
    .listen(PORT, () => {
      console.log(`  worker ${process.pid} listening on ${PORT}`);
    });
}
