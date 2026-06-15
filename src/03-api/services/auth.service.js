'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../../config');
const userRepo = require('../repositories/user.repository');
const { ConflictError, UnauthorizedError } = require('../utils/errors');

/**
 * AuthService — all authentication business logic lives here, independent of
 * Express. Controllers stay thin; services are unit-testable without HTTP.
 *
 * Security notes:
 *   - Passwords are hashed with bcrypt (slow + salted). We never store or log
 *     the plaintext.
 *   - Login returns the same generic error whether the email is unknown or the
 *     password is wrong, so attackers can't enumerate which emails exist.
 */
const AuthService = {
  async register({ email, password, name }) {
    if (userRepo.findByEmail(email)) {
      throw new ConflictError('An account with that email already exists');
    }

    const passwordHash = await bcrypt.hash(password, config.auth.bcryptRounds);
    const user = userRepo.createUser({ email, name, passwordHash });
    const token = this.issueToken(user);
    return { user, token };
  },

  async login({ email, password }) {
    const user = userRepo.findByEmailWithSecret(email);
    // Always run a compare (even with a dummy hash when user is missing) so the
    // response time doesn't reveal whether the email exists (timing attacks).
    const hash = user?.passwordHash || '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidin';
    const valid = await bcrypt.compare(password, hash);

    if (!user || !valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const publicUser = userRepo.toPublic(user);
    return { user: publicUser, token: this.issueToken(publicUser) };
  },

  /** Sign a JWT. `sub` is the standard "subject" claim (the user id). */
  issueToken(user) {
    return jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      config.auth.jwtSecret,
      { expiresIn: config.auth.jwtExpiresIn }
    );
  },
};

module.exports = AuthService;
