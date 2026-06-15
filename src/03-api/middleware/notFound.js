'use strict';

const { NotFoundError } = require('../utils/errors');

/**
 * Catch-all for unmatched routes. Mounted AFTER all real routes, so reaching
 * it means nothing handled the request. Forwards a 404 to the error handler.
 */
module.exports = function notFound(req, _res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
};
