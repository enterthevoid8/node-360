'use strict';

const express = require('express');
const os = require('node:os');
const { ok } = require('../utils/respond');
const { cache } = require('../utils/cache');
const authRoutes = require('./auth.routes');
const taskRoutes = require('./task.routes');

const router = express.Router();
const startedAt = Date.now();

// Health check — used by load balancers / container orchestrators (k8s probes).
router.get('/health', (_req, res) => {
  ok(res, {
    status: 'ok',
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    memoryMb: +(process.memoryUsage().rss / 1024 / 1024).toFixed(1),
    loadavg: os.loadavg().map((n) => +n.toFixed(2)),
    cache: cache.stats(),
    pid: process.pid,
  });
});

// Self-describing API index.
router.get('/', (_req, res) => {
  ok(res, {
    name: 'node-360 API',
    version: '1.0.0',
    endpoints: {
      'POST /api/auth/register': 'create an account',
      'POST /api/auth/login': 'obtain a JWT',
      'GET  /api/auth/me': 'current user (auth)',
      'GET  /api/tasks': 'list tasks (auth, paginated/filterable)',
      'POST /api/tasks': 'create a task (auth)',
      'GET  /api/tasks/:id': 'get one task (auth)',
      'PATCH /api/tasks/:id': 'update a task (auth)',
      'DELETE /api/tasks/:id': 'delete a task (auth)',
      'GET  /api/health': 'health + metrics',
    },
  });
});

router.use('/auth', authRoutes);
router.use('/tasks', taskRoutes);

module.exports = router;
