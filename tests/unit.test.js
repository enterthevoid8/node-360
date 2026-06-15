'use strict';

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');

const { TTLCache } = require('../src/03-api/utils/cache');
const { mapWithConcurrency } = require('../src/01-fundamentals/async-patterns');
const { Subject, sortWith, notifierFactory, createPipeline } = require('../src/02-patterns');

describe('TTLCache', () => {
  test('stores and retrieves values', () => {
    const c = new TTLCache();
    c.set('k', 42);
    assert.equal(c.get('k'), 42);
    assert.equal(c.stats().hits, 1);
  });

  test('expires entries after their TTL', async () => {
    const c = new TTLCache();
    c.set('k', 'v', 10); // 10ms TTL
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(c.get('k'), undefined);
    assert.equal(c.stats().misses, 1);
  });

  test('wrap computes once then serves from cache', async () => {
    const c = new TTLCache();
    let calls = 0;
    const producer = async () => {
      calls++;
      return 'computed';
    };
    assert.equal(await c.wrap('key', producer), 'computed');
    assert.equal(await c.wrap('key', producer), 'computed');
    assert.equal(calls, 1, 'producer should run only once');
  });

  test('evicts oldest entry when over capacity', () => {
    const c = new TTLCache({ maxEntries: 2 });
    c.set('a', 1);
    c.set('b', 2);
    c.set('c', 3); // should evict 'a'
    assert.equal(c.get('a'), undefined);
    assert.equal(c.get('c'), 3);
  });
});

describe('mapWithConcurrency', () => {
  test('preserves order and limits parallelism', async () => {
    let active = 0;
    let maxActive = 0;
    const worker = async (n) => {
      active++;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 10));
      active--;
      return n * 2;
    };
    const result = await mapWithConcurrency([1, 2, 3, 4, 5], 2, worker);
    assert.deepEqual(result, [2, 4, 6, 8, 10]);
    assert.ok(maxActive <= 2, `expected <=2 concurrent, saw ${maxActive}`);
  });
});

describe('design patterns', () => {
  test('observer subscribe/notify/unsubscribe', () => {
    const s = new Subject();
    const seen = [];
    const off = s.subscribe((d) => seen.push(d));
    s.notify('a');
    off();
    s.notify('b');
    assert.deepEqual(seen, ['a']);
  });

  test('strategy sorting', () => {
    assert.deepEqual(sortWith([3, 1, 2], 'asc'), [1, 2, 3]);
    assert.deepEqual(sortWith([3, 1, 2], 'desc'), [3, 2, 1]);
  });

  test('factory builds the right notifier', () => {
    assert.match(notifierFactory('email').send('x', 'y'), /^email/);
    assert.match(notifierFactory('sms').send('x', 'y'), /^sms/);
    assert.throws(() => notifierFactory('carrier-pigeon'));
  });

  test('middleware pipeline runs in order', () => {
    const ctx = createPipeline()
      .use((c, next) => {
        c.steps = ['one'];
        next();
      })
      .use((c) => c.steps.push('two'))
      .run({});
    assert.deepEqual(ctx.steps, ['one', 'two']);
  });
});
