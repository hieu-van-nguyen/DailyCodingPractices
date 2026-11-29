/*
 * This problem was asked by Google.
 *
 * Implement a PrefixMapSum class with the following methods:
 *
 * - insert(String key, long value): Set a given key's value in the map. If
 *   the key already exists, overwrite the value.
 * - sum(String prefix): Return the sum of all values of keys that begin with
 *   a given prefix.
 *
 * For example, you should be able to run the following code:
 *
 * mapsum.insert("columnar", 3);
 * assert mapsum.sum("col") == 3;
 *
 * mapsum.insert("column", 2);
 * assert mapsum.sum("col") == 5;
 */

"use strict";

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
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

const LONG_MAX = (1n << 63n) - 1n;
const LONG_MIN = -(1n << 63n);

function checkLong(x) {
  if (x > LONG_MAX || x < LONG_MIN) {
    throw new RangeError("long overflow");   // Java ArithmeticException
  }
  return x;
}

function addExact(a, b) {
  return checkLong(a + b);
}

function subtractExact(a, b) {
  return checkLong(a - b);
}

class Node {
  constructor() {
    this.children = new Map();
    this.total = 0n;
  }
}

/**
 * A trie in which every node stores the running total of the values of all keys passing through it, so
 * sum(prefix) is a walk down the prefix followed by one read. Overwriting a key adds only the difference
 * between the new and old value to each node on its path, and a separate map remembers the current value of every
 * key. Keys are compared by UTF-16 chars. Values and totals are BigInts emulating Java longs; an update that would
 * overflow a total throws RangeError (Java ArithmeticException) and leaves the map unchanged.
 *
 * insert: O(len(key)); sum: O(len(prefix)); Space: O(total key length)
 */
class PrefixMapSum {
  constructor() {
    this.root = new Node();
    this.values = new Map();
  }

  insert(key, value) {
    const old = this.values.has(key) ? this.values.get(key) : 0n;
    const delta = subtractExact(value, old);

    // First pass: make sure no total on the path would overflow, before changing anything.
    addExact(this.root.total, delta);
    let probe = this.root;
    for (let i = 0; i < key.length && probe !== null; i++) {
      probe = probe.children.get(key[i]) ?? null;
      if (probe !== null) {
        addExact(probe.total, delta);
      }
    }

    this.values.set(key, value);
    let node = this.root;
    node.total += delta;
    for (let i = 0; i < key.length; i++) {
      let next = node.children.get(key[i]);
      if (next === undefined) {
        next = new Node();
        node.children.set(key[i], next);
      }
      node = next;
      node.total += delta;
    }
  }

  /** Sum of the values of every key starting with prefix (0n if none; "" means all keys). */
  sum(prefix) {
    let node = this.root;
    for (let i = 0; i < prefix.length; i++) {
      node = node.children.get(prefix[i]);
      if (node === undefined) {
        return 0n;
      }
    }
    return node.total;
  }
}

function randomWord(rng, length) {
  const sb = [];
  for (let i = 0; i < length; i++) {
    sb.push("abc"[rng.nextInt(3)]);
  }
  return sb.join("");
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  const mapsum = new PrefixMapSum();
  mapsum.insert("columnar", 3n);
  let ok = mapsum.sum("col") === 3n;
  mapsum.insert("column", 2n);
  ok = ok && mapsum.sum("col") === 5n;
  check(1, ok, "prompt example: 3, then 5");

  mapsum.insert("columnar", 10n);
  ok = mapsum.sum("col") === 12n && mapsum.sum("columnar") === 10n;
  check(2, ok, `overwriting a key replaces its value rather than adding | Got: ${mapsum.sum("col")}`);

  ok = mapsum.sum("x") === 0n && mapsum.sum("columnarx") === 0n;
  check(3, ok, "unknown prefixes sum to 0");

  check(4, mapsum.sum("") === 12n, `the empty prefix covers every key | Got: ${mapsum.sum("")}`);

  const fresh = new PrefixMapSum();
  fresh.insert("a", 5n);
  fresh.insert("ab", -2n);
  fresh.insert("abc", 4n);
  ok = fresh.sum("a") === 7n && fresh.sum("ab") === 2n && fresh.sum("abc") === 4n;
  check(5, ok, `nested keys and negative values | Got: ${fresh.sum("a")}, ${fresh.sum("ab")}, ${fresh.sum("abc")}`);

  fresh.insert("a", 0n);
  ok = fresh.sum("a") === 2n && fresh.sum("") === 2n;
  check(6, ok, `overwriting with 0 removes the contribution | Got: ${fresh.sum("a")}`);

  const rng = new Random(52);
  const random = new PrefixMapSum();
  const reference = new Map();
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    if (rng.nextDouble() < 0.6) {
      const key = randomWord(rng, 1 + rng.nextInt(4));
      const value = BigInt(rng.nextInt(15) - 5);
      random.insert(key, value);
      reference.set(key, value);
    } else {
      const prefix = randomWord(rng, rng.nextInt(4));
      let expected = 0n;
      for (const [k, v] of reference) {
        if (k.startsWith(prefix)) {
          expected += v;
        }
      }
      if (random.sum(prefix) !== expected) {
        bad++;
      }
    }
  }
  check(7, bad === 0, `2000 seeded random operations match a plain map scan | Bad: ${bad}`);

  // Extra (Java): an update that would overflow a long total is rejected and changes nothing.
  const huge = new PrefixMapSum();
  huge.insert("k", LONG_MAX);
  const overflowed = throwsError(() => huge.insert("kk", 1n), RangeError);
  check(8, overflowed && huge.sum("") === LONG_MAX && huge.sum("kk") === 0n,
    "a long overflow throws RangeError (Java ArithmeticException) and leaves the map unchanged");

  if (failures > 0) process.exitCode = 1;
}

runTests();
