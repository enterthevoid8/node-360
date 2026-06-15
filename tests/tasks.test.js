'use strict';

const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, makeClient, cleanup, DEMO } = require('./helpers');

describe('Tasks API', () => {
  let server;
  let request;
  let token;

  before(async () => {
    const started = await startServer();
    server = started.server;
    request = makeClient(started.port);
    const login = await request('POST', '/api/auth/login', {
      body: { email: DEMO.email, password: DEMO.password },
    });
    token = login.body.data.token;
  });

  after(() => {
    server.close();
    cleanup();
  });

  test('lists seeded tasks with pagination metadata', async () => {
    const res = await request('GET', '/api/tasks', { token });
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.data));
    assert.ok(res.body.pagination.total >= 4);
    assert.equal(res.body.pagination.page, 1);
  });

  test('full CRUD lifecycle', async () => {
    // Create
    const created = await request('POST', '/api/tasks', {
      token,
      body: { title: 'Write tests', priority: 5 },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.status, 'todo'); // default applied
    const id = created.body.data.id;

    // Read
    const got = await request('GET', `/api/tasks/${id}`, { token });
    assert.equal(got.status, 200);
    assert.equal(got.body.data.title, 'Write tests');

    // Update
    const patched = await request('PATCH', `/api/tasks/${id}`, {
      token,
      body: { status: 'done' },
    });
    assert.equal(patched.status, 200);
    assert.equal(patched.body.data.status, 'done');

    // Delete
    const deleted = await request('DELETE', `/api/tasks/${id}`, { token });
    assert.equal(deleted.status, 204);

    // Confirm gone
    const gone = await request('GET', `/api/tasks/${id}`, { token });
    assert.equal(gone.status, 404);
  });

  test('filters by status and searches by text', async () => {
    await request('POST', '/api/tasks', { token, body: { title: 'searchable-needle', status: 'in_progress' } });
    const byStatus = await request('GET', '/api/tasks?status=in_progress', { token });
    assert.ok(byStatus.body.data.every((t) => t.status === 'in_progress'));

    const bySearch = await request('GET', '/api/tasks?search=needle', { token });
    assert.ok(bySearch.body.data.some((t) => t.title.includes('needle')));
  });

  test('rejects invalid task id format with 400', async () => {
    const res = await request('GET', '/api/tasks/not-a-uuid', { token });
    assert.equal(res.status, 400);
  });

  test('enforces ownership: user B cannot see user A task', async () => {
    // User A (demo) creates a task.
    const created = await request('POST', '/api/tasks', { token, body: { title: 'A private task' } });
    const id = created.body.data.id;

    // Register user B and log in.
    await request('POST', '/api/auth/register', {
      body: { email: 'mallory@example.com', password: 'password123', name: 'Mallory' },
    });
    const loginB = await request('POST', '/api/auth/login', {
      body: { email: 'mallory@example.com', password: 'password123' },
    });
    const tokenB = loginB.body.data.token;

    // B tries to read A's task -> 404 (we don't even reveal it exists).
    const res = await request('GET', `/api/tasks/${id}`, { token: tokenB });
    assert.equal(res.status, 404);
  });
});
