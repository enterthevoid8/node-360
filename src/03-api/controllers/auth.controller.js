'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/respond');
const AuthService = require('../services/auth.service');

/**
 * Controllers are thin: they translate HTTP <-> service calls. No business
 * logic, no persistence — just read the request, call a service, shape the
 * response. This keeps them trivial to read and the services easy to test.
 */
const AuthController = {
  register: asyncHandler(async (req, res) => {
    const result = await AuthService.register(req.body);
    created(res, result);
  }),

  login: asyncHandler(async (req, res) => {
    const result = await AuthService.login(req.body);
    ok(res, result);
  }),

  // req.user is set by the authenticate middleware from the JWT.
  me: asyncHandler(async (req, res) => {
    ok(res, { user: req.user });
  }),
};

module.exports = AuthController;
