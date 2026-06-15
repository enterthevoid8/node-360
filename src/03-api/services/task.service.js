'use strict';

const taskRepo = require('../repositories/task.repository');
const { NotFoundError } = require('../utils/errors');
const { cache } = require('../utils/cache');

/**
 * TaskService — CRUD business logic for tasks, always scoped to the owner so
 * one user can never see or touch another's tasks. Demonstrates a simple
 * cache-aside pattern with invalidation on writes.
 */
const TaskService = {
  list(ownerId, query) {
    // Cache list results briefly, keyed by owner + the exact query.
    const key = `tasks:${ownerId}:${JSON.stringify(query)}`;
    return cache.wrap(key, async () => taskRepo.listForOwner(ownerId, query), 5_000);
  },

  get(ownerId, id) {
    const task = taskRepo.findOwnedById(ownerId, id);
    if (!task) throw new NotFoundError('Task not found');
    return task;
  },

  create(ownerId, data) {
    const task = taskRepo.create({ ...data, ownerId });
    this._invalidate(ownerId);
    return task;
  },

  update(ownerId, id, patch) {
    // Ensure it exists and is owned before updating.
    this.get(ownerId, id);
    const updated = taskRepo.update(id, patch);
    this._invalidate(ownerId);
    return updated;
  },

  remove(ownerId, id) {
    this.get(ownerId, id);
    taskRepo.delete(id);
    this._invalidate(ownerId);
  },

  /** Drop any cached list pages for this owner after a mutation. */
  _invalidate(ownerId) {
    for (const key of [...cache.map.keys()]) {
      if (key.startsWith(`tasks:${ownerId}:`)) cache.delete(key);
    }
  },
};

module.exports = TaskService;
