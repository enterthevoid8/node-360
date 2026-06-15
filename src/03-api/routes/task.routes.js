'use strict';

const express = require('express');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const schemas = require('../validators/schemas');
const TaskController = require('../controllers/task.controller');

const router = express.Router();

// Every task route requires authentication. Mounting it once here applies it
// to all routes below (router-level middleware).
router.use(authenticate);

router
  .route('/')
  .get(validate(schemas.listTasks), TaskController.list)
  .post(validate(schemas.createTask), TaskController.create);

router
  .route('/:id')
  .get(validate(schemas.taskId), TaskController.get)
  .patch(validate(schemas.updateTask), TaskController.update)
  .delete(validate(schemas.taskId), TaskController.remove);

module.exports = router;
