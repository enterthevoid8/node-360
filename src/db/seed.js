'use strict';

/**
 * Seed script — creates a demo user and a few tasks so the API is usable
 * immediately. Idempotent: running it again won't duplicate data.
 *
 * Run directly:  npm run db:seed
 * It's also called automatically on server start (ensureSeeded).
 */

const bcrypt = require('bcryptjs');
const config = require('../config');
const userRepo = require('../03-api/repositories/user.repository');
const taskRepo = require('../03-api/repositories/task.repository');

const DEMO = {
  email: 'demo@node360.dev',
  name: 'Demo User',
  password: 'password123',
};

function ensureSeeded() {
  const existing = userRepo.findByEmail(DEMO.email);
  if (existing) return existing; // already seeded

  const passwordHash = bcrypt.hashSync(DEMO.password, config.auth.bcryptRounds);
  const user = userRepo.createUser({
    email: DEMO.email,
    name: DEMO.name,
    passwordHash,
    role: 'admin',
  });

  const sampleTasks = [
    { title: 'Read the README', status: 'done', priority: 1 },
    { title: 'Run the fundamentals demo', status: 'in_progress', priority: 2 },
    { title: 'Build something with the API', status: 'todo', priority: 3 },
    { title: 'Explore worker threads', status: 'todo', priority: 4 },
  ];
  for (const t of sampleTasks) taskRepo.create({ ...t, ownerId: user.id });

  return user;
}

module.exports = { ensureSeeded, DEMO };

if (require.main === module) {
  const user = ensureSeeded();
  // eslint-disable-next-line no-console
  console.log(`Seeded demo account:\n  email:    ${DEMO.email}\n  password: ${DEMO.password}`);
  console.log(`  user id:  ${user.id}`);
}
