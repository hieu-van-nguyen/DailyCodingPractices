/*
 * Given a real number n, find the square root of n. For example, given
 * n = 9, return 3
 */

"use strict";

/**
 * Binary search on the answer. For n >= 1 the root lies in [0, n]; for 0 <= n < 1 the root is
 * larger than n (sqrt(0.25) = 0.5), so the upper bound must be 1, not n. Starting from
 * hi = max(1, n) covers both cases. A fixed iteration count (200 halvings, far more than the ~60 needed to
 * exhaust double precision for moderate n) avoids the infinite loops an epsilon-based stop condition can
 * hit on floats. (For astronomically large n, beyond about 1e60, 200 halvings are no longer enough to
 * reach full precision.)
 *
 * Throws RangeError for negative or non-finite input (NaN, infinities).
 *
 * Time Complexity: O(1) -- a fixed number of iterations
 * Space Complexity: O(1)
 */
function sqrtReal(n) {
  if (Number.isNaN(n) || !Number.isFinite(n) || n < 0) {
    throw new RangeError("n must be a non-negative finite number");
  }
  if (n === 0) {
    return 0.0;
  }

  let lo = 0.0;
  let hi = Math.max(1.0, n);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (mid * mid > n) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return (lo + hi) / 2;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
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
  const testCases = [
    [9, 3.0],
    [2, 1.4142135623730951],
    [0.25, 0.5], // n < 1: the root is larger than n
    [0.01, 0.1],
    [0, 0.0],
    [1, 1.0],
    [1e12, 1e6],
    [1e-8, 1e-4],
    [16.0, 4.0],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = sqrtReal(testCase[0]);
    const ok = Math.abs(result - testCase[1]) <= 1e-12 * Math.max(testCase[1], 1e-300);
    check(number, ok, `sqrtReal(${testCase[0]}) | Expected: ${testCase[1]}, Got: ${result}`);
  }

  for (const bad of [-4, Infinity]) {
    number++;
    check(number, throwsError(() => sqrtReal(bad), RangeError), `sqrtReal(${bad}) raises RangeError`);
  }

  // Extras from the Java suite: NaN is non-finite too, and the result agrees with Math.sqrt over a range of inputs.
  number++;
  check(number, throwsError(() => sqrtReal(NaN), RangeError), "sqrtReal(NaN) raises RangeError");

  number++;
  const rng = new SeededRandom(7);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const n = Math.pow(10, rng.nextDouble() * 24 - 12);
    const expected = Math.sqrt(n);
    if (Math.abs(sqrtReal(n) - expected) > 1e-12 * expected) {
      bad++;
    }
  }
  check(number, bad === 0, `2000 seeded random inputs between 1e-12 and 1e12 agree with Math.sqrt | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
