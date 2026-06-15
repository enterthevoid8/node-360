'use strict';

/**
 * DESIGN PATTERNS in idiomatic JavaScript/Node.
 *
 * Patterns are reusable solutions to recurring design problems. We show five
 * that show up constantly in Node codebases, each with a runnable example.
 */

// ---------------------------------------------------------------------------
// 1) SINGLETON — exactly one shared instance across the whole process.
//    Node's module cache makes this almost free: a module's exports are
//    created once and reused, so exporting an instance IS a singleton.
// ---------------------------------------------------------------------------
class Logger {
  constructor() {
    this.lines = [];
  }
  log(msg) {
    this.lines.push(msg);
    return this;
  }
}
const logger = new Logger(); // shared instance

// ---------------------------------------------------------------------------
// 2) FACTORY — a function that decides which concrete class to build.
//    Callers ask for "a notifier" without knowing the concrete type.
// ---------------------------------------------------------------------------
class EmailNotifier {
  send(to, msg) {
    return `email -> ${to}: ${msg}`;
  }
}
class SmsNotifier {
  send(to, msg) {
    return `sms -> ${to}: ${msg}`;
  }
}
function notifierFactory(channel) {
  switch (channel) {
    case 'email':
      return new EmailNotifier();
    case 'sms':
      return new SmsNotifier();
    default:
      throw new Error(`unknown channel: ${channel}`);
  }
}

// ---------------------------------------------------------------------------
// 3) STRATEGY — swap an algorithm at runtime behind a common interface.
// ---------------------------------------------------------------------------
const sortStrategies = {
  asc: (a, b) => a - b,
  desc: (a, b) => b - a,
};
function sortWith(arr, strategy) {
  return [...arr].sort(sortStrategies[strategy]);
}

// ---------------------------------------------------------------------------
// 4) OBSERVER (pub/sub) — decouple producers from consumers.
//    EventEmitter is the built-in version; here is the bare idea.
// ---------------------------------------------------------------------------
class Subject {
  constructor() {
    this.observers = new Set();
  }
  subscribe(fn) {
    this.observers.add(fn);
    return () => this.observers.delete(fn); // returns an unsubscribe handle
  }
  notify(data) {
    for (const fn of this.observers) fn(data);
  }
}

// ---------------------------------------------------------------------------
// 5) MIDDLEWARE / CHAIN OF RESPONSIBILITY — compose small steps into a pipe.
//    This is the pattern Express is built on. Each step can act, then call
//    next() to pass control along, or short-circuit by not calling it.
// ---------------------------------------------------------------------------
function createPipeline() {
  const steps = [];
  return {
    use(fn) {
      steps.push(fn);
      return this;
    },
    run(ctx) {
      let i = 0;
      const next = () => {
        const step = steps[i++];
        if (step) step(ctx, next);
      };
      next();
      return ctx;
    },
  };
}

function run() {
  console.log('\n=== DESIGN PATTERNS ===');

  // Singleton
  logger.log('first').log('second');
  console.log(`  [singleton] captured ${logger.lines.length} lines`);

  // Factory
  console.log('  [factory]   ' + notifierFactory('email').send('a@x.com', 'hi'));
  console.log('  [factory]   ' + notifierFactory('sms').send('+100', 'yo'));

  // Strategy
  console.log('  [strategy]  asc  = ' + sortWith([3, 1, 2], 'asc'));
  console.log('  [strategy]  desc = ' + sortWith([3, 1, 2], 'desc'));

  // Observer
  const subject = new Subject();
  const seen = [];
  const unsubscribe = subject.subscribe((d) => seen.push(d));
  subject.notify('event-1');
  unsubscribe();
  subject.notify('event-2'); // ignored, we unsubscribed
  console.log(`  [observer]  received: ${seen.join(', ')}`);

  // Middleware pipeline
  const ctx = createPipeline()
    .use((c, next) => {
      c.trace = ['auth'];
      next();
    })
    .use((c, next) => {
      c.trace.push('validate');
      next();
    })
    .use((c) => {
      c.trace.push('handler');
      c.result = 'ok';
    })
    .run({});
  console.log(`  [middleware] ${ctx.trace.join(' -> ')} => ${ctx.result}`);
}

module.exports = {
  run,
  Logger,
  logger,
  notifierFactory,
  sortWith,
  Subject,
  createPipeline,
};

if (require.main === module) run();
