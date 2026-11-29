/*
 * This problem was recently asked by Google.
 *
 * Given a list of numbers and a number k, return whether any two numbers from the list add up to k.
 *
 * For example, given [10, 15, 3, 7] and k of 17, return true since 10 + 7 is 17.
 *
 * Bonus: Can you do this in one pass?
 *
 * (hasTwoSum below is the one-pass version: it checks each number against the set of numbers seen before it.)
 */

"use strict";

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

/**
 * Checks whether any two numbers (at different positions) in the array sum to k.
 * JS Numbers are exact up to 2^53, so k - num never overflows for 32-bit inputs.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function hasTwoSum(nums, k) {
  const seen = new Set();
  for (const num of nums) {
    if (seen.has(k - num)) {
      return true;
    }
    seen.add(num);
  }
  return false;
}

// --- Test Suite ---

// Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced.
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

function runTests() {
  const lists = [[10, 15, 3, 7], [10, 15, 3, 7], [1, 2, 3, 9], [4, 4], [-1, 5, 10], [], [5]];
  const targets = [17, 19, 8, 8, 4, 10, 5];
  const expected = [true, false, false, true, true, false, false];
  const notes = ["standard case (10 + 7)", "no pair exists", "no pair exists", "duplicate numbers forming the sum",
    "negative numbers", "empty list", "a single element cannot pair with itself"];
  let number = 0;
  for (let i = 0; i < lists.length; i++) {
    number++;
    const result = hasTwoSum(lists[i], targets[i]);
    check(number, result === expected[i], `${notes[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  check(number, hasTwoSum([INT_MAX, INT_MAX], -2) === false
    && hasTwoSum([INT_MAX, 1], INT_MIN) === false
    && hasTwoSum([INT_MAX, INT_MAX], INT_MAX) === false,
  "sums that would overflow an int are compared exactly, so no false positives");

  number++;
  const rng = new SeededRandom(560);
  let bad = 0;
  for (let round = 0; round < 3000; round++) {
    const nums = new Array(rng.nextInt(10));
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(21) - 10;
    }
    const k = rng.nextInt(31) - 15;
    let oracle = false;
    for (let i = 0; i < nums.length && !oracle; i++) {
      for (let j = i + 1; j < nums.length; j++) {
        if (nums[i] + nums[j] === k) {
          oracle = true;
          break;
        }
      }
    }
    if (hasTwoSum(nums, k) !== oracle) {
      bad++;
    }
  }
  check(number, bad === 0, `3000 seeded random arrays match the O(n^2) pair check | Mismatches: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
