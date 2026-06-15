'use strict';

/**
 * Consistent response envelopes. Every successful response looks the same,
 * which makes clients easier to write and APIs easier to evolve.
 */

function ok(res, data, status = 200, extra = {}) {
  return res.status(status).json({ success: true, data, ...extra });
}

function created(res, data) {
  return ok(res, data, 201);
}

function noContent(res) {
  return res.status(204).end();
}

module.exports = { ok, created, noContent };
