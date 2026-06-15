'use strict';

const Repository = require('../../db/repository');

/**
 * UserRepository — persistence for users. Note it never returns the password
 * hash to the outside world unless explicitly asked (findByEmailWithSecret),
 * keeping a clear boundary between "auth internals" and "public profile".
 */
class UserRepository extends Repository {
  constructor() {
    super('users');
  }

  findByEmail(email) {
    const user = this.findOne((u) => u.email === email.toLowerCase());
    return user ? this.toPublic(user) : null;
  }

  /** Internal: includes passwordHash, for the auth service only. */
  findByEmailWithSecret(email) {
    return this.findOne((u) => u.email === email.toLowerCase());
  }

  createUser({ email, name, passwordHash, role = 'user' }) {
    return this.toPublic(
      this.create({ email: email.toLowerCase(), name, passwordHash, role })
    );
  }

  /** Strip secrets before a user object leaves the data layer. */
  toPublic(user) {
    if (!user) return null;
    const { passwordHash, ...safe } = user;
    return safe;
  }
}

module.exports = new UserRepository();
