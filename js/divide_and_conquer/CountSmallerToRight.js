/*
 * This problem was asked by Google.
 *
 * Given an array of integers, return a new array where each element in the
 * new array is the number of smaller elements to the right of that element
 * in the original input array.
 *
 * For example, given the array [3, 4, 9, 6, 1], return [1, 1, 2, 1, 0],
 * since:
 *
 * - There is 1 smaller element to the right of 3
 * - There is 1 smaller element to the right of 4
 * - There are 2 smaller elements to the right of 9
 * - There is 1 smaller element to the right of 6
 * - There are no smaller elements to the right of 1
 *
 * (Same merge-sort counting idea as CountInversions.js, but attributing
 * the count to each element instead of summing it.)
 */

"use strict";

/**
 * Merge sort over indices, ordered by value. While merging a sorted left half with a sorted right half, every
 * right element taken before a given left element is strictly smaller than it (ties take the left element
 * first, so equal values are not counted) and sits to its right in the original array, so that left element's
 * count grows by the number of right elements already taken. The input array is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function countSmaller(nums) {
  const n = nums.length;
  const counts = new Array(n).fill(0);
  const order = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    order[i] = i;
  }
  sort(nums, counts, order, 0, n);
  return counts;
}

function sort(nums, counts, order, lo, hi) {
  if (hi - lo <= 1) {
    return;
  }
  const mid = (lo + hi) >>> 1;
  sort(nums, counts, order, lo, mid);
  sort(nums, counts, order, mid, hi);

  const left = order.slice(lo, mid);
  const right = order.slice(mid, hi);
  let i = 0;
  let j = 0;
  for (let k = lo; k < hi; k++) {
    if (j === right.length || (i < left.length && nums[left[i]] <= nums[right[j]])) {
      counts[left[i]] += j;
      order[k] = left[i];
      i++;
    } else {
      order[k] = right[j];
      j++;
    }
  }
}

/** Independent O(n^2) oracle used only to cross-check small inputs. */
function countSmallerByBruteForce(nums) {
  const result = new Array(nums.length).fill(0);
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[j] < nums[i]) {
        result[i]++;
      }
    }
  }
  return result;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class Random {
  constructor(seed) {
    let a = seed >>> 0;
    this._next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  nextDouble() {
    return this._next();
  }

  nextInt(bound) {
    return Math.floor(this._next() * bound);
  }

  nextBoolean() {
    return this._next() < 0.5;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

const show = (a) => `[${a.join(", ")}]`;

function runTests() {
  const inputs = [
    [3, 4, 9, 6, 1],
    [],
    [5],
    [5, 4, 3, 2, 1], // strictly decreasing
    [1, 2, 3, 4], // strictly increasing
    [2, 2, 2], // equal values are not "smaller"
    [2, 0, 1],
    [-1, -1],
  ];
  const expecteds = [
    [1, 1, 2, 1, 0], [], [0], [4, 3, 2, 1, 0], [0, 0, 0, 0], [0, 0, 0], [2, 0, 0], [0, 0],
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const snapshot = inputs[i].slice();
    const result = countSmaller(inputs[i]);
    const ok = arraysEqual(result, expecteds[i]) && arraysEqual(inputs[i], snapshot);
    check(number, ok, `nums=${show(inputs[i])} | Expected: ${show(expecteds[i])}, Got: ${show(result)}`);
  }

  number++;
  const rng = new Random(2026);
  let mismatches = 0;
  for (let round = 0; round < 300; round++) {
    const nums = new Array(rng.nextInt(13)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(11) - 5;
    }
    if (!arraysEqual(countSmaller(nums), countSmallerByBruteForce(nums))) {
      mismatches++;
    }
  }
  check(number, mismatches === 0, `300 seeded random arrays (with duplicates) match the O(n^2) oracle | Mismatches: ${mismatches}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
