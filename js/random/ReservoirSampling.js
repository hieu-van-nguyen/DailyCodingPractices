/*
 * This problem was asked by Facebook.
 *
 * Given a stream of elements too large to store in memory, pick a random
 * element from the stream with uniform probability.
 */

"use strict";

/** Small seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  /** Uniform double in [0, 1). */
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Uniform integer in [0, bound). */
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** Thrown when next() is called on an exhausted iterator (Java: NoSuchElementException). */
class NoSuchElementError extends Error {}

/** Java-style hasNext()/next() iterator over an array (also a JS iterable). */
class ArrayIterator {
  constructor(items) {
    this.items = items;
    this.index = 0;
  }

  hasNext() {
    return this.index < this.items.length;
  }

  next() {
    if (this.index >= this.items.length) {
      throw new NoSuchElementError();
    }
    return this.items[this.index++];
  }

  [Symbol.iterator]() {
    return {
      next: () => (this.hasNext() ? { value: this.next(), done: false } : { value: undefined, done: true }),
    };
  }
}

/**
 * Reservoir sampling (k=1): keep the first element as the current pick, then for each subsequent i-th
 * element (1-indexed), replace the pick with probability 1/i. This consumes the stream in a single pass and
 * never holds more than one element at a time.
 *
 * stream is a Java-style iterator exposing hasNext()/next(). An empty stream returns null. A null rng
 * means Math.random().
 *
 * Time Complexity: O(n), one pass over the stream
 * Space Complexity: O(1)
 *
 * @param {{hasNext: function(): boolean, next: function(): *}} stream
 * @param {{nextInt: function(number): number}|null} [rng]
 * @returns {*} the chosen element, or null for an empty stream
 */
function reservoirSample(stream, rng = null) {
  const nextInt = rng !== null ? (bound) => rng.nextInt(bound) : (bound) => Math.floor(Math.random() * bound);
  let chosen = null;
  let i = 0;

  while (stream.hasNext()) {
    const item = stream.next();
    i++;
    if (nextInt(i) === 0) { // probability 1/i (Python: randint(1, i) == 1)
      chosen = item;
    }
  }

  return chosen;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const rng = new SeededRandom(7);

  // Test 1: single-element stream always returns that element.
  let result = reservoirSample(new ArrayIterator([42]), rng);
  check(1, result !== null && result === 42, `Expected: 42, Got: ${result}`);

  // Test 2: empty stream returns null.
  result = reservoirSample(new ArrayIterator([]), rng);
  check(2, result === null, `Expected: null, Got: ${result}`);

  // Test 3: uniformity check over many trials. Each of the 5 elements should be picked roughly 1/5 of the
  // time; allow generous slack since this is a randomized statistical test, not an exact one.
  const population = [0, 1, 2, 3, 4];
  const trials = 20_000;
  const counts = new Array(population.length).fill(0);
  for (let t = 0; t < trials; t++) {
    const picked = reservoirSample(new ArrayIterator(population), rng);
    counts[picked]++;
  }
  const expectedShare = trials / population.length;
  let withinTolerance = true;
  for (const count of counts) {
    withinTolerance = withinTolerance && Math.abs(count - expectedShare) / expectedShare < 0.15;
  }
  check(3, withinTolerance, `Counts: [${counts.join(", ")}] | Expected each near: ${expectedShare.toFixed(0)}`);

  // Test 4: works with a true one-pass generator (not just a list iterator): elements are produced on
  // demand and never stored.
  const generator = {
    nextValue: 0,
    hasNext() {
      return this.nextValue < 1000;
    },
    next() {
      if (this.nextValue >= 1000) {
        throw new NoSuchElementError();
      }
      return this.nextValue++;
    },
  };
  result = reservoirSample(generator, rng);
  const inRange = result !== null && 0 <= result && result < 1000;
  check(4, inRange, `Got: ${result} (expected in [0, 1000))`);

  // Extra: the default (Math.random) generator also returns a member of the stream.
  const fromDefault = reservoirSample(new ArrayIterator(population));
  check(5, fromDefault !== null && population.includes(fromDefault), `default generator returns a stream element | Got: ${fromDefault}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
