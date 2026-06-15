'use strict';

const crypto = require('node:crypto');
const logger = require('../utils/logger');

/**
 * Request logger: assigns each request a short id, logs method/path on the way
 * in, and logs status + duration on the way out by hooking res 'finish'.
 * The request id is echoed in a response header so clients can correlate logs.
 */
module.exports = function requestLogger(req, res, next) {
  const id = crypto.randomBytes(4).toString('hex');
  req.id = id;
  res.setHeader('X-Request-Id', id);

  const start = process.hrtime.bigint();
  logger.debug('--> request', { id, method: req.method, path: req.originalUrl });

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info('<-- response', {
      id,
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      ms: +ms.toFixed(1),
    });
  });

  next();
};
