/*
 * This problem was asked by WhatsApp.
 *
 * Given an array of integers out of order, determine the bounds of the
 * smallest window that must be sorted in order for the entire array to be
 * sorted.
 *
 * For example, given [3, 7, 5, 6, 9], you should return (1, 3)
 */

"use strict";

/**
 * Two scans decide the window's edges.
 * - Scanning left to right with a running maximum, any element smaller than the maximum before it is out
 *   of place; the LAST such index is the window's right edge (everything after it is already at least as
 *   large as everything before it).
 * - Scanning right to left with a running minimum, any element larger than the minimum after it is out of
 *   place; the LAST such index found (the leftmost) is the window's left edge.
 * Sorting exactly that window, and nothing smaller, sorts the whole array.
 *
 * Returns `[start, end]` as inclusive indices, or `null` if the array is already sorted (no
 * window needed). The input array is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function smallestWindowToSort(nums) {
  const n = nums.length;
  let start = -1;
  let end = -1;

  let runningMax = -Infinity;
  for (let i = 0; i < n; i++) {
    if (nums[i] < runningMax) {
      end = i;
    } else {
      runningMax = nums[i];
    }
  }

  let runningMin = Infinity;
  for (let i = n - 1; i >= 0; i--) {
    if (nums[i] > runningMin) {
      start = i;
    } else {
      runningMin = nums[i];
    }
  }

  if (end === -1) {
    return null;
  }
  return [start, end];
}

/**
 * Independent oracle: the shortest slice that, once sorted, makes the whole array sorted. Returns
 * `[start, end]` (inclusive) or `null` if the array is already sorted.
 */
function smallestWindowBruteForce(nums) {
  const target = nums.slice().sort((a, b) => a - b);
  if (arraysEqual(nums, target)) {
    return null;
  }
  const n = nums.length;
  for (let length = 1; length <= n; length++) {
    for (let start = 0; start + length <= n; start++) {
      const candidate = nums.slice();
      const sortedSlice = candidate.slice(start, start + length).sort((a, b) => a - b);
      for (let j = 0; j < length; j++) {
        candidate[start + j] = sortedSlice[j];
      }
      if (arraysEqual(candidate, target)) {
        return [start, start + length - 1];
      }
    }
  }
  return null;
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
    [3, 7, 5, 6, 9],
    [1, 2, 3, 4],
    [],
    [5],
    [4, 3, 2, 1],
    [2, 1],
    [1, 3, 2, 4],
    [1, 2, 2, 1], // duplicates: the equal 2s still have to move
    [1, 2, 5, 3, 4, 6],
    [10, 1, 2, 3],
    [1, 2, 3, 0],
    [2, 2, 2, 2],
  ];
  const expecteds = [
    [1, 3], null, null, null, [0, 3], [0, 1], [1, 2], [1, 3], [2, 4], [0, 3], [0, 3], null,
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const snapshot = inputs[i].slice();
    const result = smallestWindowToSort(inputs[i]);
    const ok = arraysEqual(result, expecteds[i]) && arraysEqual(inputs[i], snapshot);
    check(number, ok, `nums=${toStr(inputs[i])} | Expected: ${toStr(expecteds[i])}, Got: ${toStr(result)}`);
  }

  number++;
  const rng = new SeededRandom(76);
  let bad = 0;
  for (let round = 0; round < 600; round++) {
    const nums = new Array(rng.nextInt(10)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(7);
    }
    if (!arraysEqual(smallestWindowToSort(nums), smallestWindowBruteForce(nums))) {
      bad++;
    }
  }
  check(number, bad === 0,
    `600 seeded random arrays (with duplicates) match the shortest-window brute force | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
