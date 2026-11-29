/*
 * This problem was asked by Amazon.
 *
 * Given an array of numbers, find the maximum sum of any contiguous
 * subarray of the array.
 *
 * For example, given the array [34, -50, 42, 14, -5, 86], the maximum sum
 * would be 137, since we would take elements 42, 14, -5, and 86.
 *
 * Given the array [-5, -1, -8, -9], the maximum sum would be 0, since we
 * would not take any elements.
 *
 * Do this in O(N) time.
 */

"use strict";

/**
 * Kadane's algorithm, with the empty subarray (sum 0) always available as a fallback per this problem's
 * variant: at each position, either extend the best running subarray ending at the previous position, or --
 * if that running sum has gone negative -- abandon it and start fresh from 0 rather than from the current
 * element, since even a single-element subarray isn't required to be taken. Sums are accumulated in a
 * Number (exact up to 2^53, far beyond the 32-bit inputs used here).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function maxSubarraySum(nums) {
  let best = 0;
  let current = 0;
  for (const num of nums) {
    current = Math.max(0, current + num);
    best = Math.max(best, current);
  }
  return best;
}

/** Independent oracle: try every contiguous subarray (including the empty one). */
function bruteForce(nums) {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      best = Math.max(best, sum);
    }
  }
  return best;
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

const listStr = (arr) => `[${arr.join(", ")}]`;

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const MAX_VALUE = 2147483647;
  const inputs = [[34, -50, 42, 14, -5, 86], [-5, -1, -8, -9], [], [5], [-5], [1, 2, 3, 4]];
  const expecteds = [137, 0, 0, 5, 0, 10];

  for (let i = 0; i < inputs.length; i++) {
    const result = maxSubarraySum(inputs[i]);
    check(
      i + 1,
      result === expecteds[i],
      `Input: ${listStr(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`
    );
  }

  const rng = new SeededRandom(7);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const nums = new Array(rng.nextInt(12)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(41) - 20;
    }
    if (maxSubarraySum(nums) !== bruteForce(nums)) {
      bad++;
    }
  }
  check(7, bad === 0, `2000 seeded random arrays match the O(n^2) subarray enumeration | Mismatches: ${bad}`);

  const huge = new Array(100000).fill(MAX_VALUE);
  check(
    8,
    maxSubarraySum(huge) === 100000 * MAX_VALUE,
    `sums far beyond the int range are accumulated beyond 32 bits | Got: ${maxSubarraySum(huge)}`
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
