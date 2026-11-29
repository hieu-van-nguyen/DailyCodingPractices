/*
 * This problem was asked by Google.
 *
 * Implement a key value store, where keys and values are integers, with the following methods:
 *
 * update(key, vl): updates the value at key to val, or sets it if doesn't exist
 * get(key): returns the value with key, or null if no such value exists
 * maxKey(val): returns the largest key with value val, or null if no key with that value exists
 * For example, if we ran the following calls:
 *
 * kv.update(1, 1)
 * kv.update(2, 1)
 * And then called kv.maxKey(1), it should return 2, since it's the largest key with value 1
 */

"use strict";

/** Small binary heap; the element for which compare(a, b) < 0 comes out first. */
class Heap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  size() {
    return this.items.length;
  }

  peek() {
    return this.items[0];
  }

  add(item) {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll() {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      while (true) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && this.compare(items[left], items[smallest]) < 0) smallest = left;
        if (right < items.length && this.compare(items[right], items[smallest]) < 0) smallest = right;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
}

/** Max-heap order for BigInt keys. */
function reverseOrder(a, b) {
  return a > b ? -1 : a < b ? 1 : 0;
}

/**
 * A hash map key -> value answers get in O(1). For maxKey we also keep, for every value, a max-heap of the keys
 * that have been given that value (a heap with a reverse-order comparator; keys are not negated, so the
 * extreme 64-bit values are safe).
 *
 * update(key, v) writes the map and, if the value changed, pushes the key onto v's heap. It does NOT remove
 * the key from its old value's heap (that would be O(n)); instead stale entries are discarded lazily: when
 * maxKey(v) looks at the top of v's heap, it pops entries whose key no longer holds value v (or that are
 * duplicates of an already seen state) until the top is genuine. Each pushed entry is popped at most once, so the
 * cost is amortised O(log n) per operation.
 *
 * Keys and values are BigInts (Java used longs, and the tests use Long.MIN_VALUE / Long.MAX_VALUE, which a
 * Number cannot hold exactly); get and maxKey return null for "no such value". Passing a Number throws
 * TypeError.
 *
 * Time Complexity: get O(1); update and maxKey O(log n) amortised
 * Space Complexity: O(number of updates) because stale entries wait to be purged
 */
class IntegerKeyValueStore {
  constructor() {
    this.values = new Map();
    this.keysByValue = new Map();
  }

  /** Updates the value at key to val, or sets it if it does not exist. */
  update(key, val) {
    if (typeof key !== "bigint" || typeof val !== "bigint") {
      throw new TypeError("key and val must be BigInt");
    }
    const current = this.values.get(key);
    if (current !== undefined && current === val) {
      return;
    }
    this.values.set(key, val);
    let heap = this.keysByValue.get(val);
    if (heap === undefined) {
      heap = new Heap(reverseOrder);
      this.keysByValue.set(val, heap);
    }
    heap.add(key);
  }

  /** Returns the value stored at key, or null if no such key exists (a stored 0n is a real value). */
  get(key) {
    const value = this.values.get(key);
    return value === undefined ? null : value;
  }

  /** Returns the largest key with value val, or null if no key holds that value. */
  maxKey(val) {
    const heap = this.keysByValue.get(val);
    if (heap === undefined) {
      return null;
    }
    while (heap.size() > 0 && this.values.get(heap.peek()) !== val) {
      heap.poll();
    }
    if (heap.size() === 0) {
      this.keysByValue.delete(val);
      return null;
    }
    return heap.peek();
  }
}

// --- Test Suite ---

const LONG_MIN = -(2n ** 63n);
const LONG_MAX = 2n ** 63n - 1n;

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }
  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** True if actual is a (non-null) BigInt equal to expected (a Number or BigInt literal is converted). */
function is(actual, expected) {
  return actual !== null && actual === BigInt(expected);
}

function show(value) {
  return value === null ? "null" : String(value);
}

function runTests() {
  let kv = new IntegerKeyValueStore();
  kv.update(1n, 1n);
  kv.update(2n, 1n);
  check(1, is(kv.maxKey(1n), 2), `prompt example: keys 1 and 2 hold 1, so maxKey(1) is 2 | Got: ${show(kv.maxKey(1n))}`);

  check(2, is(kv.get(1n), 1) && is(kv.get(2n), 1) && kv.get(3n) === null,
    "get returns the value, or null for a missing key");

  check(3, kv.maxKey(99n) === null && new IntegerKeyValueStore().maxKey(0n) === null,
    "maxKey of a value nobody holds is null");

  kv.update(2n, 5n);
  check(4, is(kv.maxKey(1n), 1) && is(kv.maxKey(5n), 2) && is(kv.get(2n), 5),
    `updating a key moves it to its new value (maxKey(1) falls back to 1) | Got: ${show(kv.maxKey(1n))}, ${show(kv.maxKey(5n))}`);

  kv.update(2n, 1n);
  kv.update(2n, 1n);
  check(5, is(kv.maxKey(1n), 2) && kv.maxKey(5n) === null,
    "a key moving back to a value is found again, and repeating an update changes nothing");

  kv.update(-4n, 1n);
  kv.update(0n, 1n);
  check(6, is(kv.maxKey(1n), 2) && is(kv.get(-4n), 1), "negative keys and zero are fine; the largest key still wins");

  kv = new IntegerKeyValueStore();
  kv.update(7n, 0n);
  check(7, is(kv.get(7n), 0) && is(kv.maxKey(0n), 7) && kv.get(8n) === null,
    "a stored value of 0 is a real value, not 'missing'");

  let testNumber = 7;
  const configs = [[173, 6, 3], [174, 40, 5], [175, 500, 20]];
  for (const [seed, keyRange, valueRange] of configs) {
    testNumber++;
    const rng = new Random(seed);
    const subject = new IntegerKeyValueStore();
    const oracle = new Map();
    let bad = null;
    for (let step = 0; step < 5000; step++) {
      const key = BigInt(rng.nextInt(2 * keyRange + 1) - keyRange);
      const val = BigInt(rng.nextInt(valueRange + 1));
      subject.update(key, val);
      oracle.set(key, val);
      const query = BigInt(rng.nextInt(valueRange + 2));
      let expected = null;
      for (const [k, v] of oracle) {
        if (v === query && (expected === null || k > expected)) {
          expected = k;
        }
      }
      const got = subject.maxKey(query);
      if (got !== expected || !is(subject.get(key), val) || subject.get(1_000_000_000n) !== null) {
        bad = `mismatch at step ${step}`;
        break;
      }
    }
    check(testNumber, bad === null, `5000 seeded random updates and queries (${2 * keyRange + 1} keys, `
      + `${valueRange + 1} values) match a plain map scan | ${bad === null ? "" : bad}`);
  }

  testNumber++;
  kv = new IntegerKeyValueStore();
  const n = 100_000;
  for (let k = 0; k < n; k++) {
    kv.update(BigInt(k), 1n);
  }
  for (let k = 0; k < n; k++) {
    kv.update(BigInt(k), 2n);
  }
  check(testNumber, kv.maxKey(1n) === null && is(kv.maxKey(2n), n - 1),
    `${n} keys moved from value 1 to 2: stale entries are purged lazily and the answers stay right`);

  // Extra Java case: extreme long keys and values (no negation trick, so Long.MIN_VALUE works).
  testNumber++;
  kv = new IntegerKeyValueStore();
  kv.update(LONG_MIN, LONG_MAX);
  kv.update(LONG_MAX, LONG_MAX);
  kv.update(0n, LONG_MIN);
  let ok = is(kv.maxKey(LONG_MAX), LONG_MAX) && is(kv.maxKey(LONG_MIN), 0);
  kv.update(LONG_MAX, 0n);
  ok = ok && is(kv.maxKey(LONG_MAX), LONG_MIN) && is(kv.maxKey(0n), LONG_MAX);
  check(testNumber, ok, "extreme keys and values (Long.MIN_VALUE / Long.MAX_VALUE) are handled");

  if (failures > 0) process.exitCode = 1;
}

runTests();
