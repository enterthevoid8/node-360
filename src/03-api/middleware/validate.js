'use strict';

const { BadRequestError } = require('../utils/errors');

/**
 * validate(schema) — returns middleware that validates req.body/query/params
 * against the provided Zod schemas. On success it replaces each part with the
 * PARSED+COERCED value (so downstream code gets numbers, defaults, etc.). On
 * failure it throws a 400 BadRequestError with field-level details.
 *
 * @param {{ body?: ZodType, query?: ZodType, params?: ZodType }} schema
 */
module.exports = function validate(schema) {
  return (req, _res, next) => {
    const errors = [];

    for (const part of ['body', 'query', 'params']) {
      if (!schema[part]) continue;
      const result = schema[part].safeParse(req[part]);
      if (result.success) {
        // Assign coerced/validated data back. Note: req.query can be a getter
        // on some Express versions, so we mutate its keys instead of replacing.
        if (part === 'query') {
          for (const k of Object.keys(req.query)) delete req.query[k];
          Object.assign(req.query, result.data);
        } else {
          req[part] = result.data;
        }
      } else {
        for (const issue of result.error.issues) {
          errors.push({
            field: [part, ...issue.path].join('.'),
            message: issue.message,
          });
        }
      }
    }

    if (errors.length) {
      return next(new BadRequestError('Validation failed', errors));
    }
    next();
  };
};
