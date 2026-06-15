'use strict';

/**
 * EVENTS — the EventEmitter and the observer model at the heart of Node.
 *
 * Streams, HTTP servers, sockets, the process object — almost everything in
 * Node is an EventEmitter. Understanding it explains most of the platform.
 */

const EventEmitter = require('node:events');

function run() {
  console.log('\n=== EVENTS ===');

  // 1) Basic emitter: register listeners with .on(), fire them with .emit().
  const bus = new EventEmitter();

  bus.on('order:created', (order) => {
    console.log(`  [email]   send confirmation for order ${order.id}`);
  });
  bus.on('order:created', (order) => {
    console.log(`  [stock]   reserve ${order.qty} unit(s)`);
  });

  // 2) once() fires a single time, then auto-removes itself.
  bus.once('startup', () => console.log('  [startup] this runs exactly once'));
  bus.emit('startup');
  bus.emit('startup'); // ignored

  // Emitting an event runs every listener synchronously, in registration order.
  bus.emit('order:created', { id: 'A-100', qty: 3 });

  // 3) Subclassing EventEmitter to build a small domain object.
  class Timer extends EventEmitter {
    start(ms) {
      this.emit('start');
      setTimeout(() => this.emit('done', ms), ms);
      return this;
    }
  }

  // 4) The special 'error' event: if emitted with no listener, Node throws.
  //    Always attach an error listener to long-lived emitters.
  const t = new Timer();
  t.on('error', (e) => console.error('  [timer] error:', e.message));

  return new Promise((resolve) => {
    t.on('start', () => console.log('  [timer] started'));
    t.on('done', (ms) => {
      console.log(`  [timer] fired after ${ms}ms`);
      resolve();
    });
    t.start(50);
  });
}

module.exports = { run };

if (require.main === module) run();
