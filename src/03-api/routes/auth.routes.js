'use strict';

const express = require('express');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const schemas = require('../validators/schemas');
const AuthController = require('../controllers/auth.controller');

const router = express.Router();

// Public endpoints.
router.post('/register', validate(schemas.register), AuthController.register);
router.post('/login', validate(schemas.login), AuthController.login);

// Protected: requires a valid JWT.
router.get('/me', authenticate, AuthController.me);

module.exports = router;
