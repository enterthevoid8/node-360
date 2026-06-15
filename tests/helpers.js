'use strict';

/**
 * Test helper. Boots the real Express app on an ephemeral port (port 0 lets
 * the OS pick a free one) and provides a tiny promise-based HTTP client.
 *
 * Using the real app over a real socket is a true integration test — it
 * exercises routing, middleware, validation, auth, and the error handler
 * exactly as production would.
 */

const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

// Point the datastore at a throwaway temp file BEFORE anything loads config.
const tmpDb = path.join(os.tmpdir(), `node360-test-${process.pid}-${Date.now()}.json`);
process.env.DB_FILE = tmpDb;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.RATE_LIMIT_MAX = '100000'; // don't rate-limit the test run

const { createApp } = require('../src/03-api/app');
const { ensureSeeded, DEMO } = require('../src/db/seed');

async function startServer() {
  ensureSeeded();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  return { server, port };
}

function makeClient(port) {
  return function request(method, p, { token, body } = {}) {
    return new Promise((resolve, reject) => {
      const data = body ? JSON.stringify(body) : null;
      const req = http.request(
        {
          host: '127.0.0.1',
          port,
          path: p,
          method,
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
          },
        },
        (res) => {
          let buf = '';
          res.on('data', (c) => (buf += c));
          res.on('end', () =>
            resolve({ status: res.statusCode, headers: res.headers, body: buf ? JSON.parse(buf) : null })
          );
        }
      );
      req.on('error', reject);
      if (data) req.write(data);
      req.end();
    });
  };
}

function cleanup() {
  try {
    fs.rmSync(tmpDb, { force: true });
  } catch {
    /* ignore */
  }
}

module.exports = { startServer, makeClient, cleanup, DEMO };
