'use strict';

/**
 * A tiny, dependency-free persistent datastore backed by a single JSON file.
 *
 * WHY THIS EXISTS
 * Real apps use Postgres, MySQL, MongoDB, SQLite, etc. Those require either a
 * running server or a native module that has to be compiled. To keep this
 * learning project "clone and run" with zero friction, we implement a minimal
 * store ourselves. The Repository layer (see repositories/) hides this choice,
 * so you can later swap this out for a real database without touching the
 * business logic. See README "Swapping the database" for how.
 *
 * CONCEPTS DEMONSTRATED
 * - Synchronous vs asynchronous file IO
 * - Atomic writes (write to a temp file, then rename) to avoid corruption
 * - In-memory caching of data with write-through persistence
 * - A document store organized into "collections" (like tables)
 */

const fs = require('node:fs');
const path = require('node:path');

class JsonStore {
  /** @param {string} file Absolute path to the backing JSON file. */
  constructor(file) {
    this.file = file;
    /** @type {Record<string, any[]>} collectionName -> array of records */
    this.data = {};
    this._loaded = false;
  }

  /** Load data from disk into memory (creates the file if missing). */
  load() {
    const dir = path.dirname(this.file);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    if (fs.existsSync(this.file)) {
      try {
        const raw = fs.readFileSync(this.file, 'utf8');
        this.data = raw.trim() ? JSON.parse(raw) : {};
      } catch (err) {
        throw new Error(`[JsonStore] Failed to parse ${this.file}: ${err.message}`);
      }
    } else {
      this.data = {};
      this._flush();
    }
    this._loaded = true;
    return this;
  }

  _ensureLoaded() {
    if (!this._loaded) this.load();
  }

  /**
   * Persist the in-memory data to disk atomically.
   * We write to a temporary file first, then rename it over the real file.
   * rename() is atomic on the same filesystem, so a crash mid-write can never
   * leave a half-written, corrupt database file.
   */
  _flush() {
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.file);
  }

  /** Return (and lazily create) a collection array by name. */
  collection(name) {
    this._ensureLoaded();
    if (!this.data[name]) this.data[name] = [];
    return this.data[name];
  }

  /** Replace a collection's contents and persist. */
  saveCollection(name, records) {
    this._ensureLoaded();
    this.data[name] = records;
    this._flush();
  }
}

// A single shared store instance for the whole app (see Singleton pattern).
const config = require('../config');
const store = new JsonStore(config.db.file);

module.exports = { JsonStore, store };
