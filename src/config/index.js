'use strict';

/**
 * Centralized configuration.
 *
 * CONCEPTS DEMONSTRATED
 * - Reading environment variables (process.env)
 * - A tiny zero-dependency .env parser (so you understand what `dotenv` does)
 * - Failing fast on invalid config (validation at boot)
 * - Exporting an immutable config object (Object.freeze)
 *
 * In production you would usually use the `dotenv` package, but parsing it
 * ourselves is a great way to learn the fs + string-processing fundamentals.
 */

const fs = require('node:fs');
const path = require('node:path');

/**
 * Minimal .env parser. Loads KEY=VALUE pairs into process.env without
 * overwriting variables that are already set in the real environment.
 */
function loadDotEnv(envPath) {
  if (!fs.existsSync(envPath)) return;

  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    // Skip blank lines and comments.
    if (!trimmed || trimmed.startsWith('#')) continue;

    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;

    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();

    // Strip surrounding quotes if present.
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

// Load .env from the project root (two levels up from this file).
const projectRoot = path.resolve(__dirname, '..', '..');
loadDotEnv(path.join(projectRoot, '.env'));

/** Helper: read an env var with a default and basic type coercion. */
function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

const config = {
  env: process.env.NODE_ENV || 'development',
  isProd: (process.env.NODE_ENV || 'development') === 'production',

  server: {
    port: num(process.env.PORT, 3000),
    host: process.env.HOST || '0.0.0.0',
  },

  realtime: {
    port: num(process.env.WS_PORT, 3001),
  },

  auth: {
    // NEVER hard-code real secrets. This default exists only so the demo runs
    // out of the box. Override it via the .env file in any real deployment.
    jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
    bcryptRounds: num(process.env.BCRYPT_ROUNDS, 10),
  },

  rateLimit: {
    windowMs: num(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
    max: num(process.env.RATE_LIMIT_MAX, 100),
  },

  db: {
    // Path to the JSON file that backs our pure-JS persistence layer.
    file: process.env.DB_FILE || path.join(projectRoot, 'data', 'db.json'),
  },

  paths: {
    root: projectRoot,
    public: path.join(projectRoot, 'public'),
  },
};

// Validate critical config and fail fast on obviously broken setups.
if (config.isProd && config.auth.jwtSecret.startsWith('dev-only')) {
  throw new Error(
    '[config] Refusing to start in production with the default JWT secret. Set JWT_SECRET.'
  );
}

// Freeze to prevent accidental mutation at runtime.
module.exports = Object.freeze(config);
