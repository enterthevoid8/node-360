# node-360

A single, runnable Node.js project that tours the platform **end to end** — from
core fundamentals to a production-shaped REST API, realtime WebSockets, and
multi-core concurrency. It's built to be read as much as run: every file is
heavily commented to explain *why*, not just *how*.

There are **no external services to install** (no database server, no Docker).
Clone, `npm install`, and everything works.

```bash
npm install
npm start          # REST API + playground at http://localhost:3000
npm test           # run the full test suite
npm run menu       # interactive menu to explore every module
```

Demo login (seeded automatically): **demo@node360.dev** / **password123**

---

## Who this is for

| Level | Start here |
|-------|-----------|
| **Beginner** | `src/01-fundamentals/` — events, streams, async/await, the event loop, buffers, crypto, modules. Run `npm run demo:fundamentals`. |
| **Intermediate** | `src/02-patterns/` and `src/03-api/` — design patterns, then a real layered REST API with auth, validation, and error handling. |
| **Advanced** | `src/04-realtime/` and `src/05-advanced/` — WebSockets, worker threads, the cluster module, and child processes. |

---

## Project layout

```
node-360/
├── src/
│   ├── index.js                # interactive menu (npm run menu)
│   ├── config/                 # env loading + validated, frozen config
│   ├── db/                     # JSON-backed store + generic Repository + seed
│   ├── 01-fundamentals/        # core Node, each demo runnable on its own
│   │   ├── events.js  streams.js  filesystem.js  async-patterns.js
│   │   ├── crypto.js  buffers.js  event-loop.js  esm-example.mjs
│   │   └── index.js            # runs them all in order
│   ├── 02-patterns/            # singleton, factory, strategy, observer, middleware
│   ├── 03-api/                 # the main event: a layered REST API
│   │   ├── app.js  server.js   # app assembly + listen/graceful shutdown
│   │   ├── routes/  controllers/  services/  repositories/
│   │   ├── middleware/         # auth, validate, rateLimit, logger, errorHandler, notFound
│   │   ├── validators/         # Zod schemas
│   │   └── utils/              # logger, errors, cache, asyncHandler, respond
│   ├── 04-realtime/            # WebSocket chat (server + browser client)
│   └── 05-advanced/            # worker-threads, cluster, child-process
├── public/index.html          # interactive API playground (served at /)
├── tests/                      # node:test integration + unit tests
├── data/                       # generated JSON datastore (git-ignored)
├── .env.example  .gitignore  package.json
```

---

## Architecture of the REST API

The API follows a classic **layered architecture**. A request flows downward;
each layer has one job and never reaches around its neighbors:

```
HTTP request
   │
   ▼
Routes        → declare paths + which middleware/handler runs
   │
   ▼
Middleware    → auth (JWT), validation (Zod), rate limit, logging
   │
   ▼
Controllers   → translate HTTP ⇄ service calls (thin, no logic)
   │
   ▼
Services      → business rules, ownership checks, caching (testable, no HTTP)
   │
   ▼
Repositories  → the only code that knows how data is stored
   │
   ▼
Datastore     → JSON file today; swappable for SQL/NoSQL tomorrow
```

Why bother? Each seam is independently testable and replaceable. The services
have no idea Express exists; the repositories hide the database. That's what
keeps a codebase changeable as it grows.

### Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | — | Create an account, returns a JWT |
| POST | `/api/auth/login` | — | Exchange credentials for a JWT |
| GET | `/api/auth/me` | ✅ | Current user from the token |
| GET | `/api/tasks` | ✅ | List tasks (filter, search, sort, paginate) |
| POST | `/api/tasks` | ✅ | Create a task |
| GET | `/api/tasks/:id` | ✅ | Get one task you own |
| PATCH | `/api/tasks/:id` | ✅ | Update a task |
| DELETE | `/api/tasks/:id` | ✅ | Delete a task |
| GET | `/api/health` | — | Uptime, memory, cache stats |

### Try it from the command line

```bash
# 1. Log in and capture the token
TOKEN=$(curl -s -X POST localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@node360.dev","password":"password123"}' \
  | node -pe 'JSON.parse(require("fs").readFileSync(0)).data.token')

# 2. List tasks (filtered + paginated)
curl -s "localhost:3000/api/tasks?status=todo&sortBy=priority&order=asc&limit=5" \
  -H "Authorization: Bearer $TOKEN"

# 3. Create one
curl -s -X POST localhost:3000/api/tasks \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Ship it","priority":5}'
```

Or just open <http://localhost:3000> and use the **playground** UI.

---

## Concept coverage

A checklist of what this project demonstrates, and where to find it.

**Core runtime** — modules (CommonJS + ESM interop), `EventEmitter`, streams
(`Readable`/`Writable`/`Transform`/`pipeline` + backpressure), filesystem
(sync/callback/promise APIs), `Buffer` and binary encodings, the `crypto`
module (hashing, HMAC, scrypt, AES-256-GCM), and event-loop ordering
(`nextTick` vs microtasks vs `setImmediate` vs `setTimeout`).
→ `src/01-fundamentals/`

**Async** — callbacks → promises → async/await, `Promise.all/race/allSettled/any`,
error handling, and a from-scratch concurrency limiter.
→ `src/01-fundamentals/async-patterns.js`

**Design patterns** — singleton (via the module cache), factory, strategy,
observer/pub-sub, and the middleware/chain-of-responsibility pattern Express
is built on. → `src/02-patterns/`

**Web / API** — Express app assembly, routing, layered architecture, JWT auth +
bcrypt, role-based authorization, Zod validation at the boundary, custom error
classes + centralized error handling, structured logging with request ids,
rate limiting, an in-memory TTL cache with invalidation, pagination/filtering/
sorting, security headers (helmet), CORS, health checks, and graceful shutdown.
→ `src/03-api/`

**Realtime** — WebSocket server with rooms, broadcast, presence, and
ping/pong heartbeats; plus a zero-build browser client. → `src/04-realtime/`

**Concurrency & processes** — worker threads for CPU-bound work, the cluster
module for multi-core HTTP scaling, and child processes (`spawn`/`exec`/`fork`
with IPC). → `src/05-advanced/`

**Testing** — integration tests that boot the real app on an ephemeral port and
unit tests for the cache, concurrency limiter, and patterns — all using the
built-in `node:test` runner (zero test dependencies). → `tests/`

---

## All the commands

| Command | What it does |
|---------|--------------|
| `npm start` | Start the REST API (and the playground) on port 3000 |
| `npm run dev` | Same, with auto-restart on file changes (`node --watch`) |
| `npm test` | Run the full test suite |
| `npm run test:watch` | Re-run tests on change |
| `npm run menu` | Interactive menu to launch any module |
| `npm run demo:fundamentals` | Run all the core-runtime demos |
| `npm run demo:patterns` | Run the design-pattern demos |
| `npm run demo:realtime` | Start the WebSocket chat (open :3002 in two tabs) |
| `npm run demo:workers` | Worker-threads parallelism benchmark |
| `npm run demo:cluster` | Fork an HTTP server across CPU cores (:3003) |
| `npm run demo:child` | Child-process spawn/exec/fork demo |
| `npm run db:seed` | (Re)seed the demo account and sample tasks |

---

## Configuration

Everything has a default, so no `.env` is required. To customize, copy
`.env.example` to `.env`. Notable settings: `PORT`, `JWT_SECRET` (the app
**refuses to start in production** with the default), `JWT_EXPIRES_IN`,
`BCRYPT_ROUNDS`, `RATE_LIMIT_MAX`, and `LOG_LEVEL`. See `.env.example` for the
full list with comments.

---

## Swapping the database

The pure-JS JSON store keeps this project dependency-free, but it's deliberately
hidden behind the `Repository` class (`src/db/repository.js`). To move to a real
database you only touch that layer:

1. `npm install better-sqlite3` (or `pg`, `mongodb`, etc.).
2. Reimplement the `Repository` methods (`create`, `findById`, `update`,
   `delete`, `paginate`, …) against your driver.
3. That's it — controllers, services, routes, and tests are untouched, because
   they only ever talk to repositories.

This is the practical payoff of the repository pattern: the persistence choice
is a single, swappable seam.

---

## Notes & caveats

- The in-memory cache and rate limiter store state **per process**. Across
  multiple instances you'd back them with Redis. They're written from scratch
  here so you can see the mechanics.
- The JSON datastore is great for learning and small tools, not for high
  concurrency — it serializes the whole file on every write. See "Swapping the
  database" above.
- Secrets in `.env.example` are placeholders. Never commit a real `.env`.

## License

MIT — use it, fork it, learn from it.
