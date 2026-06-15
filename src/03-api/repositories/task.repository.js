'use strict';

const Repository = require('../../db/repository');

/**
 * TaskRepository — persistence for tasks, scoped per owner. Demonstrates
 * building filtered/sorted/paginated queries on top of the generic base.
 */
class TaskRepository extends Repository {
  constructor() {
    super('tasks');
  }

  /**
   * List a user's tasks with optional status filter + search, sorted+paginated.
   * @param {string} ownerId
   * @param {object} query { status, search, sortBy, order, page, limit }
   */
  listForOwner(ownerId, query = {}) {
    const { status, search, sortBy = 'createdAt', order = 'desc', page = 1, limit = 10 } = query;

    const predicate = (t) => {
      if (t.ownerId !== ownerId) return false;
      if (status && t.status !== status) return false;
      if (search) {
        const hay = (t.title + ' ' + (t.description || '')).toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    };

    return this.paginate({ predicate, sortBy, order, page, limit });
  }

  findOwnedById(ownerId, id) {
    return this.findOne((t) => t.id === id && t.ownerId === ownerId);
  }
}

module.exports = new TaskRepository();
