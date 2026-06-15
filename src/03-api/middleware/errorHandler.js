'use strict';

const config = require('../../config');
const logger = require('../utils/logger');
const { AppError } = require('../utils/errors');

/**
 * Central error handler. Express identifies error middleware by its FOUR
 * arguments (err, req, res, next) — that signature is required even if `next`
 * is unused. Every thrown error and every next(err) ends up here.
 *
 * Strategy:
 *   - Operational errors (our AppError subclasses): return their statusCode +
 *     message + any field details. These are safe to show clients.
 *   - Unknown errors (bugs, library throws): log the full error, return a
 *     generic 500 so we never leak stack traces or internals to clients.
 */
// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, _next) {
  const isOperational = err instanceof AppError && err.isOperational;
  const statusCode = isOperational ? err.statusCode : 500;

  if (isOperational) {
    logger.warn('operational error', { id: req.id, msg: err.message, status: statusCode });
  } else {
    logger.error('unexpected error', { id: req.id, msg: err.message, stack: err.stack });
  }

  const body = {
    success: false,
    error: {
      message: isOperational ? err.message : 'Internal server error',
      statusCode,
    },
  };

  if (isOperational && err.details) body.error.details = err.details;
  // Only expose stack traces outside production, and only for debugging help.
  if (!config.isProd && !isOperational) body.error.stack = err.stack;

  res.status(statusCode).json(body);
};
