/*
 * This problem was asked by Google.
 *
 * Given an integer n and a list of integers l, write a function that
 * randomly generates a number from 0 to n-1 that isn't in l (uniform).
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

/** Thrown by the replaying test supplier once its values run out (Java: NoSuchElementException). */
class NoSuchElementError extends Error {}

/**
 * Rejection sampling: draw uniformly from [0, n - 1] and retry whenever the draw lands in the excluded set.
 * Every allowed value has equal probability of being accepted on each try, so the conditional distribution
 * over accepted draws is exactly uniform over the allowed values.
 *
 * Requires at least one value in [0, n - 1] to not be excluded, or the retry loop would never terminate.
 * As in the Python version the check is on the number of distinct excluded values: if it is at least n,
 * RangeError is thrown (even if some excluded values lie outside [0, n - 1]).
 * randFn (nullable/optional) replaces the default uniform draw over [0, n - 1], for deterministic tests.
 *
 * Time Complexity: O(1) expected (amortized over the n / (n - |excluded|) expected tries), after an
 * O(|excluded|) set conversion
 * Space Complexity: O(|excluded|)
 *
 * @param {number} n
 * @param {Iterable<number>} excluded
 * @param {(function(): number)|null} [randFn]
 * @returns {number}
 */
function randExcluding(n, excluded, randFn = null) {
  const excludedSet = new Set(excluded);
  if (excludedSet.size >= n) {
    throw new RangeError("every value in [0, n - 1] is excluded; no valid draw exists");
  }

  const draw = randFn !== null ? randFn : () => Math.floor(Math.random() * n);

  while (true) {
    const candidate = draw();
    if (!excludedSet.has(candidate)) {
      return candidate;
    }
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** A supplier replaying the given values in order (NoSuchElementError once they run out). */
function sequence(...values) {
  let position = 0;
  return () => {
    if (position >= values.length) {
      throw new NoSuchElementError("no more values");
    }
    return values[position++];
  };
}

function runTests() {
  // Deterministic trace: the fixture must START with an excluded value so the rejection/retry branch is
  // actually exercised.
  const result1 = randExcluding(5, [2, 4], sequence(2, 4, 1));
  check(1, result1 === 1, `Rejects 2, 4, then accepts 1 | Expected: 1, Got: ${result1}`);

  // No rejection needed.
  const result2 = randExcluding(5, [0, 1], sequence(3));
  check(2, result2 === 3, `No rejection needed | Expected: 3, Got: ${result2}`);

  // Live-random path: only assert hard invariants -- range, never in the excluded list, and every allowed
  // value eventually appears (the latter with a seeded generator).
  const excluded = [1, 3];
  let inRange = true;
  let neverExcluded = true;
  for (let i = 0; i < 2000; i++) {
    const v = randExcluding(5, excluded);
    inRange = inRange && 0 <= v && v < 5;
    neverExcluded = neverExcluded && !excluded.includes(v);
  }
  const rng = new SeededRandom(2024);
  const results = new Set();
  for (let i = 0; i < 2000; i++) {
    results.add(randExcluding(5, excluded, () => rng.nextInt(5)));
  }
  const expectedResults = [0, 2, 4];
  const sortedResults = Array.from(results).sort((a, b) => a - b);
  check(3, inRange, "All results within [0, n-1]");
  check(4, neverExcluded, "No result is ever in the excluded list");
  check(
    5,
    sortedResults.length === expectedResults.length && sortedResults.every((v, i) => v === expectedResults[i]),
    `All allowed values appeared at least once | Got: [${sortedResults.join(", ")}]`
  );

  // Every value excluded -> no valid draw exists, should raise.
  const raised = throwsError(() => randExcluding(3, [0, 1, 2]), RangeError);
  check(6, raised, "All values excluded raises RangeError");

  // Extra: duplicates in the list count once; n <= 0 has no valid draw either.
  const duplicatesOk = randExcluding(3, [0, 0, 0, 1, 1], sequence(0, 1, 2)) === 2;
  const zeroRaises = throwsError(() => randExcluding(0, []), RangeError);
  check(7, duplicatesOk && zeroRaises, "duplicate excluded values count once; n = 0 raises RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
