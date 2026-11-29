/*
 * This problem was asked by Amazon.
 *
 * Given an array and a number k that's smaller than the length of the
 * array, rotate the array to the right k elements in-place
 */

"use strict";

/**
 * Three reversals, entirely in place: reverse the whole array, then reverse the first k elements and the
 * remaining n - k. For [1, 2, 3, 4, 5] and k = 2: [5, 4, 3, 2, 1] -> [4, 5, 3, 2, 1] -> [4, 5, 1, 2, 3].
 *
 * The same array object is modified and returned. Though the prompt promises k < n, k is reduced
 * modulo n (floor modulo, so a negative k rotates left); an empty array is returned unchanged.
 *
 * This single function also covers the generic list case of the Java version (any array, e.g. of strings).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 *
 * @param {Array} nums array (of numbers, strings, ...) rotated in place
 * @param {number} k rotation amount
 * @returns {Array} the same array object
 */
function rotateRight(nums, k) {
  const n = nums.length;
  if (n === 0) {
    return nums;
  }
  const shift = ((k % n) + n) % n; // floorMod

  reverse(nums, 0, n - 1);
  reverse(nums, 0, shift - 1);
  reverse(nums, shift, n - 1);
  return nums;
}

function reverse(nums, left, right) {
  let l = left;
  let r = right;
  while (l < r) {
    const tmp = nums[l];
    nums[l] = nums[r];
    nums[r] = tmp;
    l++;
    r--;
  }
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

function arraysEqual(a, b) {
  if (a === null || b === null) return a === b;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function toStr(a) {
  return a === null ? "null" : `[${a.join(", ")}]`;
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const inputs = [
    [1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5, 6],
    [1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5], // a full turn
    [1, 2, 3, 4, 5], // wraps past the length
    [1, 2, 3, 4, 5], // negative rotates left
    [1],
    [],
  ];
  const ks = [2, 1, 0, 4, 5, 7, -1, 3, 2];
  const expecteds = [
    [4, 5, 1, 2, 3],
    [6, 1, 2, 3, 4, 5],
    [1, 2, 3, 4, 5],
    [2, 3, 4, 5, 1],
    [1, 2, 3, 4, 5],
    [4, 5, 1, 2, 3],
    [2, 3, 4, 5, 1],
    [1],
    [],
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const nums = inputs[i];
    const result = rotateRight(nums, ks[i]);
    const ok = arraysEqual(result, expecteds[i]) && result === nums;
    check(number, ok, `k=${ks[i]}, expected ${toStr(expecteds[i])} in place | Got: ${toStr(result)}`);
  }

  // The Python test rotates a list of strings; the same function handles arrays of any element type.
  number++;
  const letters = ["a", "b", "c"];
  const rotated = rotateRight(letters, 1);
  check(number, arraysEqual(rotated, ["c", "a", "b"]) && rotated === letters,
    `k=1, expected [c, a, b] in place (list of strings) | Got: ${toStr(rotated)}`);

  number++;
  const rng = new SeededRandom(23);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const nums = new Array(1 + rng.nextInt(10)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(10);
    }
    const n = nums.length;
    const k = rng.nextInt(n);
    const expected = nums.slice(n - k).concat(nums.slice(0, n - k)); // slicing oracle: nums[n-k:] + nums[:n-k]
    const working = nums.slice();
    if (!arraysEqual(rotateRight(working, k), expected)) {
      bad++;
    }
  }
  check(number, bad === 0, `300 seeded random arrays match the slicing oracle | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
