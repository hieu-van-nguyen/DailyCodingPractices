/*
 * This problem was asked by Square.
 *
 * Assume you have access to a function tossBiased() which returns 0 or 1
 * with a probability that's not 50-50 (but also not 0-100 or 100-0). You
 * do not know the bias of the coin.
 *
 * Write a function to simulate an unbiased coin toss.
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

/**
 * A biased coin: returns 1 with probability 0.7, 0 with probability 0.3. Optionally driven by a
 * caller-supplied (e.g. seeded) generator exposing nextDouble(); defaults to Math.random().
 *
 * @param {{nextDouble: function(): number}|null} [rng]
 * @returns {number}
 */
function tossBiased(rng = null) {
  const u = rng !== null ? rng.nextDouble() : Math.random();
  return u < 0.7 ? 1 : 0;
}

/**
 * Von Neumann's trick: toss the biased coin twice. P(0,1) and P(1,0) are both p*(1-p) -- exactly equal
 * regardless of the bias p -- so treat (0,1) as "unbiased 0" and (1,0) as "unbiased 1". A (0,0) or (1,1) pair
 * is uninformative (it doesn't distinguish the coin's two faces), so discard it and retry. tossBiasedFn
 * defaults to the built-in biased coin.
 *
 * Time Complexity: O(1) expected (retry probability < 1 as long as the coin isn't deterministic)
 * Space Complexity: O(1)
 *
 * @param {function(): number} [tossBiasedFn]
 * @returns {number}
 */
function unbiasedToss(tossBiasedFn = () => tossBiased()) {
  while (true) {
    const first = tossBiasedFn();
    const second = tossBiasedFn();
    if (first === 0 && second === 1) {
      return 0;
    }
    if (first === 1 && second === 0) {
      return 1;
    }
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function sequence(...values) {
  let position = 0;
  return () => values[position++];
}

function runTests() {
  // Deterministic trace: (1,1) is discarded (uninformative), then (0,1) maps to 0.
  const result1 = unbiasedToss(sequence(1, 1, 0, 1));
  check(1, result1 === 0, `(1,1) discarded, then (0,1) -> 0 | Expected: 0, Got: ${result1}`);

  // Second deterministic trace: (0,0) discarded, then (1,0) -> 1.
  const result2 = unbiasedToss(sequence(0, 0, 1, 0));
  check(2, result2 === 1, `(0,0) discarded, then (1,0) -> 1 | Expected: 1, Got: ${result2}`);

  // Live-random path with the actual biased coin (seeded for determinism): only assert the hard invariants.
  const rng = new SeededRandom(2024);
  const seen = new Set();
  let inRange = true;
  for (let i = 0; i < 2000; i++) {
    const v = unbiasedToss(() => tossBiased(rng));
    inRange = inRange && (v === 0 || v === 1);
    seen.add(v);
  }
  check(3, inRange, "All results are 0 or 1");
  check(4, seen.size === 2 && seen.has(0) && seen.has(1), "Both outcomes occur over 2000 trials");

  if (failures > 0) process.exitCode = 1;
}

runTests();
