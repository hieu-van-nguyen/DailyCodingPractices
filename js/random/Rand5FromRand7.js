/*
 * This problem was asked by Two Sigma.
 *
 * Using a function rand7() that returns an integer from 1 to 7 (inclusive)
 * with uniform probability, implement a function rand5() that returns an
 * integer from 1 to 5 (inclusive).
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

/** The given primitive: a uniform integer from 1 to 7 (inclusive). */
function rand7() {
  return Math.floor(Math.random() * 7) + 1;
}

/**
 * Rejection sampling: 1..7 doesn't divide evenly into 5 equal buckets, so reject any draw above 5 and
 * retry -- the remaining 1..5 values are exactly uniform. rand7Fn defaults to the built-in rand7().
 *
 * Time Complexity: O(1) expected (rejection probability 2/7 per try)
 * Space Complexity: O(1)
 *
 * @param {function(): number} [rand7Fn]
 * @returns {number}
 */
function rand5(rand7Fn = rand7) {
  while (true) {
    const num = rand7Fn();
    if (num <= 5) {
      return num;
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
  // Deterministic trace: the sequence must START with a rejected value (6 or 7) so the retry branch is
  // actually exercised, not skipped.
  const result = rand5(sequence(7, 6, 3));
  check(1, result === 3, `Deterministic sequence (7, 6 rejected, then 3) | Expected: 3, Got: ${result}`);

  // A sequence with no rejections at all.
  const result2 = rand5(sequence(5));
  check(2, result2 === 5, `No rejection needed | Expected: 5, Got: ${result2}`);

  // Live-random path (seeded here): only assert hard invariants -- range and that every value 1-5 is
  // eventually seen -- never a distribution claim.
  const rng = new SeededRandom(57);
  const seen = new Array(6).fill(0);
  let inRange = true;
  for (let i = 0; i < 5000; i++) {
    const v = rand5(() => rng.nextInt(7) + 1);
    inRange = inRange && 1 <= v && v <= 5;
    if (v >= 1 && v <= 5) {
      seen[v]++;
    }
  }
  let allSeen = true;
  for (let v = 1; v <= 5; v++) {
    allSeen = allSeen && seen[v] > 0;
  }
  check(3, inRange, "All results within [1, 5]");
  check(4, allSeen, "All values 1-5 appeared at least once");

  // Extra: the default rand7() source stays in range, and every accepted input maps to itself.
  let defaultInRange = true;
  for (let i = 0; i < 2000; i++) {
    const v = rand5();
    defaultInRange = defaultInRange && 1 <= v && v <= 5;
  }
  let identity = true;
  for (let v = 1; v <= 5; v++) {
    identity = identity && rand5(sequence(v)) === v;
  }
  check(5, defaultInRange && identity, "default rand7() source yields values in [1, 5]; inputs 1-5 are accepted unchanged");

  if (failures > 0) process.exitCode = 1;
}

runTests();
