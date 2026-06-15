'use strict';

/**
 * A tiny structured logger. Real projects use pino/winston, but building a
 * small one teaches log levels, structured (JSON) output, and why you inject
 * a logger rather than calling console.log everywhere.
 */

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };

class Logger {
  constructor({ level = 'info', pretty = true } = {}) {
    this.level = level;
    this.pretty = pretty;
  }

  _log(level, msg, meta) {
    if (LEVELS[level] > LEVELS[this.level]) return;

    const entry = { ts: new Date().toISOString(), level, msg, ...meta };

    if (this.pretty) {
      const tag = level.toUpperCase().padEnd(5);
      const metaStr = meta && Object.keys(meta).length ? ' ' + JSON.stringify(meta) : '';
      console.log(`${entry.ts} ${tag} ${msg}${metaStr}`);
    } else {
      // JSON lines — easy for log aggregators (Datadog, ELK, CloudWatch) to parse.
      console.log(JSON.stringify(entry));
    }
  }

  error(msg, meta) {
    this._log('error', msg, meta);
  }
  warn(msg, meta) {
    this._log('warn', msg, meta);
  }
  info(msg, meta) {
    this._log('info', msg, meta);
  }
  debug(msg, meta) {
    this._log('debug', msg, meta);
  }
}

const config = require('../../config');

module.exports = new Logger({
  level: process.env.LOG_LEVEL || (config.isProd ? 'info' : 'debug'),
  pretty: !config.isProd,
});
module.exports.Logger = Logger;
