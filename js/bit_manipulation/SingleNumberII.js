/*
 * This problem was asked by Google.
 *
 * Given an array of integers where every integer occurs three times except
 * for one integer, which only occurs once, find and return the
 * non-duplicated integer.
 *
 * For example, given [6, 1, 3, 3, 3, 6, 6], return 1. Given
 * [13, 19, 13, 13], return 19.
 *
 * Do this in O(N) time and O(1) space.
 *
 * Note: the Python implementation assumes non-negative integers, because Python integers are
 * arbitrary-precision and the bitwise trick below relies on a fixed-width two's-complement representation. The
 * JavaScript port uses the built-in 32-bit bitwise operators, which are exactly that fixed-width
 * representation, so it also handles negative numbers.
 */

"use strict";

/**
 * Finds the integer that occurs once when every other integer occurs three times.
 *
 * Tracks, per bit position, how many numbers seen so far have that bit set -- but only modulo 3, using two
 * accumulators instead of 32 separate counters. `ones` holds bits that have appeared exactly once
 * (mod 3) since being last cleared; `twos` holds bits that have appeared exactly twice (mod 3). A bit
 * cycles ones -> twos -> cleared as it's seen a 1st, 2nd, and 3rd time, so any bit still set in
 * `ones` after processing every number belongs to the singleton.
 *
 * Supported range: any signed 32-bit integer, negative values included. An empty array returns 0 (as in the
 * Python version); input that does not follow the three-times rule gives an unspecified result.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function singleNumber(nums) {
  let ones = 0;
  let twos = 0;

  for (const num of nums) {
    ones = (ones ^ num) & ~twos;
    twos = (twos ^ num) & ~ones;
  }

  return ones;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Java Arrays.toString formatting. */
function fmt(arr) {
  return `[${arr.join(", ")}]`;
}

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  /** Signed 32-bit int, like Random.nextInt(). */
  nextInt32() {
    return this.nextUint32() | 0;
  }

  nextInt(bound) {
    return Math.floor((this.nextUint32() / 4294967296) * bound);
  }
}

/** Fisher-Yates shuffle (Collections.shuffle(list, rng)). */
function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
}

function runTests() {
  const MIN_VALUE = -2147483648;
  const MAX_VALUE = 2147483647;
  const inputs = [
    [6, 1, 3, 3, 3, 6, 6],
    [13, 19, 13, 13],
    [0, 0, 0, 5],
    [42],
    [2, 2, 2, 7, 7, 7, 9],
  ];
  const expected = [1, 19, 5, 42, 9];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = singleNumber(inputs[i]);
    check(number, result === expected[i], `Input: ${fmt(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  check(
    number,
    singleNumber([-7, -7, 4, -7]) === 4 &&
      singleNumber([-3, 5, 5, 5, -3, -3, -2]) === -2 &&
      singleNumber([MIN_VALUE, 9, 9, 9]) === MIN_VALUE &&
      singleNumber([MAX_VALUE, MAX_VALUE, -1, MAX_VALUE]) === -1 &&
      singleNumber([]) === 0,
    "negative numbers, Integer.MIN_VALUE and the empty array (an extension of the non-negative Python version)"
  );

  number++;
  const rng = new Random(33);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const list = [];
    const counts = new Map();
    const single = rng.nextInt32();
    list.push(single);
    counts.set(single, 1);
    const groups = rng.nextInt(8);
    for (let g = 0; g < groups; g++) {
      const v = rng.nextInt(4) === 0 ? rng.nextInt(7) - 3 : rng.nextInt32();
      if (counts.has(v)) {
        continue;
      }
      counts.set(v, 3);
      list.push(v, v, v);
    }
    shuffle(list, rng);
    const nums = list.slice();
    let oracle = 0;
    for (const [key, value] of counts) {
      if (value === 1) {
        oracle = key;
      }
    }
    if (singleNumber(nums) !== oracle) {
      bad++;
    }
  }
  check(number, bad === 0, `2000 seeded random shuffled arrays match a frequency-map oracle | Mismatches: ${bad}`);

  number++;
  const big = new Array(3 * 50000 + 1).fill(0);
  for (let i = 0; i < 50000; i++) {
    big[3 * i] = i;
    big[3 * i + 1] = i;
    big[3 * i + 2] = i;
  }
  big[big.length - 1] = 123456789;
  check(number, singleNumber(big) === 123456789, "150001 elements in one linear pass finds the single number");

  if (failures > 0) process.exitCode = 1;
}

runTests();
