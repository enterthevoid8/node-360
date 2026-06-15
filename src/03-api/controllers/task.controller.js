'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { ok, created, noContent } = require('../utils/respond');
const TaskService = require('../services/task.service');

const TaskController = {
  list: asyncHandler(async (req, res) => {
    const { items, pagination } = await TaskService.list(req.user.id, req.query);
    ok(res, items, 200, { pagination });
  }),

  get: asyncHandler(async (req, res) => {
    const task = TaskService.get(req.user.id, req.params.id);
    ok(res, task);
  }),

  create: asyncHandler(async (req, res) => {
    const task = TaskService.create(req.user.id, req.body);
    created(res, task);
  }),

  update: asyncHandler(async (req, res) => {
    const task = TaskService.update(req.user.id, req.params.id, req.body);
    ok(res, task);
  }),

  remove: asyncHandler(async (req, res) => {
    TaskService.remove(req.user.id, req.params.id);
    noContent(res);
  }),
};

module.exports = TaskController;
