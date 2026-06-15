'use strict';

/**
 * Generic Repository base class.
 *
 * THE REPOSITORY PATTERN
 * A repository is the single place that knows how records of one type are
 * stored and retrieved. Services and controllers talk to repositories, never
 * to the raw datastore. This gives you one seam to change persistence: today
 * it's a JSON file; tomorrow it could be SQLite or Postgres and nothing above
 * this layer needs to change.
 *
 * CONCEPTS DEMONSTRATED
 * - Class inheritance (subclasses set the collection name)
 * - Encapsulation (the store is hidden behind a small CRUD API)
 * - Simple in-memory querying, sorting, and pagination
 * - Generating unique IDs without an external dependency
 */

const crypto = require('node:crypto');
const { store } = require('./store');

class Repository {
  /** @param {string} collection The collection (table) name. */
  constructor(collection) {
    if (!collection) throw new Error('Repository requires a collection name');
    this.collection = collection;
  }

  _records() {
    return store.collection(this.collection);
  }

  _persist(records) {
    store.saveCollection(this.collection, records);
  }

  /** Create a new record, assigning an id and timestamps. */
  create(data) {
    const now = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    const records = this._records();
    records.push(record);
    this._persist(records);
    return record;
  }

  /** Return all records, optionally filtered by a predicate. */
  findAll(predicate) {
    const records = this._records();
    return predicate ? records.filter(predicate) : [...records];
  }

  /** Find one record by id, or null. */
  findById(id) {
    return this._records().find((r) => r.id === id) || null;
  }

  /** Find the first record matching a predicate, or null. */
  findOne(predicate) {
    return this._records().find(predicate) || null;
  }

  /** Update a record by id with a partial patch. Returns the updated record or null. */
  update(id, patch) {
    const records = this._records();
    const idx = records.findIndex((r) => r.id === id);
    if (idx === -1) return null;

    records[idx] = {
      ...records[idx],
      ...patch,
      id: records[idx].id, // never let the id be overwritten
      updatedAt: new Date().toISOString(),
    };
    this._persist(records);
    return records[idx];
  }

  /** Delete a record by id. Returns true if something was deleted. */
  delete(id) {
    const records = this._records();
    const next = records.filter((r) => r.id !== id);
    if (next.length === records.length) return false;
    this._persist(next);
    return true;
  }

  /**
   * Paginate + sort a set of records.
   * @param {object} opts
   * @param {Function} [opts.predicate] filter function
   * @param {string}  [opts.sortBy='createdAt']
   * @param {'asc'|'desc'} [opts.order='desc']
   * @param {number} [opts.page=1]
   * @param {number} [opts.limit=10]
   */
  paginate({ predicate, sortBy = 'createdAt', order = 'desc', page = 1, limit = 10 } = {}) {
    let rows = this.findAll(predicate);

    rows.sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      if (av === bv) return 0;
      const cmp = av > bv ? 1 : -1;
      return order === 'asc' ? cmp : -cmp;
    });

    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * limit;
    const items = rows.slice(start, start + limit);

    return {
      items,
      pagination: { page: safePage, limit, total, totalPages },
    };
  }
}

module.exports = Repository;
