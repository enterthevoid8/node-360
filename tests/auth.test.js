'use strict';

const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, makeClient, cleanup, DEMO } = require('./helpers');

describe('Auth API', () => {
  let server;
  let request;

  before(async () => {
    const started = await startServer();
    server = started.server;
    request = makeClient(started.port);
  });

  after(() => {
    server.close();
    cleanup();
  });

  test('registers a new user and returns a token', async () => {
    const res = await request('POST', '/api/auth/register', {
      body: { email: 'alice@example.com', password: 'password123', name: 'Alice' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.email, 'alice@example.com');
    assert.ok(res.body.data.token, 'should return a JWT');
    // The password hash must never leak to the client.
    assert.equal(res.body.data.user.passwordHash, undefined);
  });

  test('rejects duplicate registration with 409', async () => {
    const res = await request('POST', '/api/auth/register', {
      body: { email: DEMO.email, password: 'password123', name: 'Dup' },
    });
    assert.equal(res.status, 409);
  });

  test('rejects weak password with 400 and field details', async () => {
    const res = await request('POST', '/api/auth/register', {
      body: { email: 'bob@example.com', password: 'short', name: 'Bob' },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.statusCode, 400);
    assert.ok(res.body.error.details.some((d) => d.field === 'body.password'));
  });

  test('logs in the seeded demo user', async () => {
    const res = await request('POST', '/api/auth/login', {
      body: { email: DEMO.email, password: DEMO.password },
    });
    assert.equal(res.status, 200);
    assert.ok(res.body.data.token);
  });

  test('rejects wrong password with generic 401', async () => {
    const res = await request('POST', '/api/auth/login', {
      body: { email: DEMO.email, password: 'wrongpassword' },
    });
    assert.equal(res.status, 401);
    // Message must not reveal whether the email exists.
    assert.match(res.body.error.message, /invalid email or password/i);
  });

  test('GET /me requires a valid token', async () => {
    const noToken = await request('GET', '/api/auth/me');
    assert.equal(noToken.status, 401);

    const login = await request('POST', '/api/auth/login', {
      body: { email: DEMO.email, password: DEMO.password },
    });
    const me = await request('GET', '/api/auth/me', { token: login.body.data.token });
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, DEMO.email);
  });
});
