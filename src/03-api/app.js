'use strict';

/**
 * Express application assembly.
 *
 * Order matters in Express — middleware runs top to bottom. The shape is:
 *   security headers -> CORS -> body parsing -> logging -> rate limit
 *   -> static files -> API routes -> 404 -> central error handler (last)
 *
 * We export the app WITHOUT calling listen() here, so tests can import the app
 * and drive it directly (e.g. with supertest) without binding a port.
 */

const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const config = require('../config');
const requestLogger = require('./middleware/requestLogger');
const rateLimit = require('./middleware/rateLimit');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const apiRoutes = require('./routes');

function createApp() {
  const app = express();

  // Trust the first proxy hop so req.ip reflects the real client behind nginx,
  // load balancers, etc. (needed for correct rate limiting & logging).
  app.set('trust proxy', 1);

  // Security headers (helmet sets sensible defaults: CSP, HSTS, etc.).
  app.use(helmet());

  // Cross-origin requests (open here for the demo; lock down in production).
  app.use(cors());

  // Parse JSON and urlencoded bodies, with a size cap to prevent abuse.
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));

  // Per-request logging with ids and durations.
  app.use(requestLogger);

  // Basic rate limiting across the whole API.
  app.use(rateLimit());

  // Serve the static API playground at "/".
  app.use(express.static(config.paths.public));

  // Versioned API surface.
  app.use('/api', apiRoutes);

  // Fallback to index.html for the root convenience.
  app.get('/', (_req, res) => res.sendFile(path.join(config.paths.public, 'index.html')));

  // Anything unmatched -> 404 -> error handler.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
