/*
 * This problem was asked by Two Sigma.
 *
 * Using a function rand5() that returns an integer from 1 to 5 (inclusive)
 * with uniform probability, implement a function rand7() that returns an
 * integer from 1 to 7 (inclusive).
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

/** The given primitive: a uniform integer from 1 to 5 (inclusive). */
function rand5() {
  return Math.floor(Math.random() * 5) + 1;
}

/**
 * Combine two independent rand5() calls into a uniformly random integer in [1, 25]:
 * (rand5() - 1) * 5 + rand5() covers 1..25 with each value equally likely. Reject values above 21 (the
 * largest multiple of 7 that fits in the range) and resample, so the remaining 1..21 values map onto 1..7
 * with exactly uniform probability -- no bias, just an unbounded (but geometrically fast-terminating)
 * number of retries. rand5Fn defaults to the built-in rand5().
 *
 * Time Complexity: O(1) expected (rejection probability 4/25 per try)
 * Space Complexity: O(1)
 *
 * @param {function(): number} [rand5Fn]
 * @returns {number}
 */
function rand7(rand5Fn = rand5) {
  while (true) {
    const num = (rand5Fn() - 1) * 5 + rand5Fn();
    if (num <= 21) {
      return ((num - 1) % 7) + 1;
    }
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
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
  const trials = 10000;
  const rng = new SeededRandom(75);
  let inRange = true;
  const seen = new Array(8).fill(false);
  for (let i = 0; i < trials; i++) {
    const v = rand7(() => rng.nextInt(5) + 1);
    inRange = inRange && 1 <= v && v <= 7;
    if (v >= 1 && v <= 7) {
      seen[v] = true;
    }
  }
  let allSeen = true;
  for (let v = 1; v <= 7; v++) {
    allSeen = allSeen && seen[v];
  }
  check(1, inRange, `All ${trials} results within [1, 7]`);
  check(2, allSeen, "All values 1-7 appeared at least once");

  // Deterministic check: feed a fixed cycle of rand5() outputs and confirm the mapping/rejection logic
  // behaves as designed. The first pair produces a value above the rejection threshold, forcing a retry;
  // the second pair is then the one actually mapped to a result.
  const result = rand7(sequence(5, 5, // (5-1)*5+5 = 25 -> rejected (>21), retry
    5, 1));                           // (5-1)*5+1 = 21 -> maps to (21-1)%7+1 = 7
  check(3, result === 7, `Deterministic sequence | Expected: 7, Got: ${result}`);

  // Extra: exhaustively enumerate all 25 equally likely pairs; the 21 accepted ones must hit each of
  // 1..7 exactly three times (exact uniformity), and the 4 others are rejected.
  const hits = new Array(8).fill(0);
  let rejected = 0;
  for (let a = 1; a <= 5; a++) {
    for (let b = 1; b <= 5; b++) {
      const num = (a - 1) * 5 + b;
      if (num <= 21) {
        hits[rand7(sequence(a, b))]++;
      } else {
        rejected++;
      }
    }
  }
  let uniform = rejected === 4;
  for (let v = 1; v <= 7; v++) {
    uniform = uniform && hits[v] === 3;
  }
  check(4, uniform, "enumerating all 25 pairs: 21 accepted, each of 1-7 exactly 3 times, 4 rejected");

  let defaultInRange = true;
  for (let i = 0; i < 2000; i++) {
    const v = rand7();
    defaultInRange = defaultInRange && 1 <= v && v <= 7;
  }
  check(5, defaultInRange, "default rand5() source yields values in [1, 7]");

  if (failures > 0) process.exitCode = 1;
}

runTests();
