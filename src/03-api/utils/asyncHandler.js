'use strict';

/**
 * asyncHandler — wrap an async route handler so that any rejected promise is
 * forwarded to Express's error-handling middleware via next(err).
 *
 * Without this, an unhandled rejection inside an `async` handler would NOT be
 * caught by Express (it only catches synchronous throws), and the request
 * would hang forever. This one-liner removes try/catch from every controller.
 */
module.exports = function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
