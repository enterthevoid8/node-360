'use strict';

/**
 * Validation schemas using Zod.
 *
 * Validate at the boundary: never trust client input. Each schema validates a
 * specific part of the request (body / query / params). The validate()
 * middleware (see middleware/validate.js) runs these and returns a clean 400
 * with field-level details on failure.
 */

const { z } = require('zod');

const email = z.string().trim().toLowerCase().email('must be a valid email');
const password = z.string().min(8, 'must be at least 8 characters').max(128);

const schemas = {
  register: {
    body: z.object({
      email,
      password,
      name: z.string().trim().min(1, 'name is required').max(80),
    }),
  },

  login: {
    body: z.object({
      email,
      password: z.string().min(1, 'password is required'),
    }),
  },

  createTask: {
    body: z.object({
      title: z.string().trim().min(1, 'title is required').max(200),
      description: z.string().trim().max(2000).optional(),
      status: z.enum(['todo', 'in_progress', 'done']).default('todo'),
      priority: z.coerce.number().int().min(1).max(5).default(3),
      dueDate: z.string().datetime({ message: 'must be ISO 8601' }).optional(),
    }),
  },

  updateTask: {
    params: z.object({ id: z.string().uuid('invalid task id') }),
    body: z
      .object({
        title: z.string().trim().min(1).max(200).optional(),
        description: z.string().trim().max(2000).optional(),
        status: z.enum(['todo', 'in_progress', 'done']).optional(),
        priority: z.coerce.number().int().min(1).max(5).optional(),
        dueDate: z.string().datetime().optional(),
      })
      .refine((obj) => Object.keys(obj).length > 0, {
        message: 'provide at least one field to update',
      }),
  },

  taskId: {
    params: z.object({ id: z.string().uuid('invalid task id') }),
  },

  listTasks: {
    query: z.object({
      status: z.enum(['todo', 'in_progress', 'done']).optional(),
      search: z.string().trim().max(100).optional(),
      sortBy: z.enum(['createdAt', 'updatedAt', 'priority', 'title']).default('createdAt'),
      order: z.enum(['asc', 'desc']).default('desc'),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
    }),
  },
};

module.exports = schemas;
