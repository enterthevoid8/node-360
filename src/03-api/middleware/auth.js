'use strict';

const jwt = require('jsonwebtoken');
const config = require('../../config');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

/**
 * authenticate — require a valid Bearer JWT. On success, attaches the decoded
 * token payload to req.user. On failure, throws 401.
 *
 * Header format:  Authorization: Bearer <token>
 */
function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new UnauthorizedError('Missing or malformed Authorization header'));
  }

  try {
    const payload = jwt.verify(token, config.auth.jwtSecret);
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch (err) {
    // jwt throws TokenExpiredError / JsonWebTokenError — both map to 401.
    next(new UnauthorizedError('Invalid or expired token'));
  }
}

/**
 * authorize(...roles) — gate a route to specific roles. Must run AFTER
 * authenticate. Example: router.delete('/x', authenticate, authorize('admin'))
 */
function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new UnauthorizedError());
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('Insufficient permissions'));
    }
    next();
  };
}

module.exports = { authenticate, authorize };
