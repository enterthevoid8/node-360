'use strict';

/**
 * Server entry point.
 *
 * Responsibilities beyond "listen on a port":
 *   - Ensure the database is seeded on first run (demo convenience).
 *   - Graceful shutdown: stop accepting new connections, finish in-flight
 *     requests, then exit. This is what lets zero-downtime deploys work.
 *   - Last-resort handlers for uncaughtException / unhandledRejection so a
 *     stray bug logs loudly and exits cleanly instead of zombifying.
 */

const http = require('node:http');
const config = require('../config');
const logger = require('./utils/logger');
const { createApp } = require('./app');
const { ensureSeeded } = require('../db/seed');

ensureSeeded(); // idempotent: only seeds if the users collection is empty

const app = createApp();
const server = http.createServer(app);

server.listen(config.server.port, config.server.host, () => {
  logger.info('server listening', {
    url: `http://localhost:${config.server.port}`,
    env: config.env,
    pid: process.pid,
  });
  logger.info('open the API playground in your browser, or try the demo login');
});

// --- Graceful shutdown -----------------------------------------------------
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.warn(`${signal} received — shutting down gracefully`);

  // Stop accepting new connections; callback fires once existing ones close.
  server.close((err) => {
    if (err) {
      logger.error('error during shutdown', { msg: err.message });
      process.exit(1);
    }
    logger.info('closed remaining connections — bye');
    process.exit(0);
  });

  // Force-exit if connections don't drain in time.
  setTimeout(() => {
    logger.error('forced shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// --- Last-resort safety nets ----------------------------------------------
process.on('unhandledRejection', (reason) => {
  logger.error('unhandledRejection', { reason: String(reason) });
});
process.on('uncaughtException', (err) => {
  logger.error('uncaughtException — exiting', { msg: err.message, stack: err.stack });
  // An uncaught exception leaves the process in an unknown state; exit.
  process.exit(1);
});

module.exports = server;
