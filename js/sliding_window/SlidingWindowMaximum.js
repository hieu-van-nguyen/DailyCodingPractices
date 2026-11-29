/*
 * This problem was asked by Google.
 *
 * Given an array of integers and a number k, where 1 <= k <= length of the
 * array, compute the maximum values of each subarray of length k.
 *
 * For example, given array = [10, 5, 2, 7, 8, 7] and k = 3, we should get:
 * [10, 7, 8, 8], since:
 *
 * 10 = max(10, 5, 2)
 * 7 = max(5, 2, 7)
 * 8 = max(2, 7, 8)
 * 8 = max(7, 8, 7)
 *
 * Do this in O(n) time and O(k) space. You can modify the input array
 * in-place and you do not need to store the results. You can simply print
 * them out as you compute them.
 */

"use strict";

/**
 * Monotonic decreasing deque of indices: before adding the current index, pop from the back any indices
 * whose values are <= the current value (they can never be the max again while the current value is in
 * the window). Pop from the front any index that has fallen out of the window (done before the push, so at most k indices are ever held). The front of the deque is
 * always the max for the current window. The deque is a small circular buffer of capacity k, so the working
 * space really is O(k).
 *
 * Returns an empty array for an empty input, k <= 0, or k larger than the array.
 *
 * Time Complexity: O(n) - each index is pushed and popped at most once
 * Space Complexity: O(k) working space (the deque holds at most k indices); the returned array is
 * O(n-k+1) and not counted toward the problem's O(k) bound
 */
function slidingWindowMaximum(nums, k) {
  if (nums.length === 0 || k <= 0 || k > nums.length) {
    return [];
  }

  const window = new Array(k).fill(0); // circular buffer of indices, values in decreasing order
  let head = 0;
  let size = 0;
  const result = new Array(nums.length - k + 1).fill(0);

  for (let i = 0; i < nums.length; i++) {
    if (size > 0 && window[head] <= i - k) { // front index has fallen out of the window
      head = (head + 1) % k;
      size--;
    }
    while (size > 0 && nums[window[(head + size - 1) % k]] <= nums[i]) {
      size--;
    }
    window[(head + size) % k] = i;
    size++;

    if (i >= k - 1) {
      result[i - k + 1] = nums[window[head]];
    }
  }

  return result;
}

/** Independent oracle: scan every window. */
function slidingWindowMaximumBruteForce(nums, k) {
  if (nums.length === 0 || k <= 0 || k > nums.length) {
    return [];
  }
  const result = new Array(nums.length - k + 1).fill(0);
  for (let start = 0; start < result.length; start++) {
    let max = nums[start];
    for (let i = start + 1; i < start + k; i++) {
      max = Math.max(max, nums[i]);
    }
    result[start] = max;
  }
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Formats a list like Java's Arrays.toString. */
function fmt(list) {
  return `[${list.join(", ")}]`;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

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

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

function runTests() {
  const inputs = [
    [10, 5, 2, 7, 8, 7],
    [1, 2, 3, 4, 5],
    [5, 4, 3, 2, 1],
    [9],
    [4, 4, 4, 4],
    [1, 3, -1, -3, 5, 3, 6, 7],
  ];
  const ks = [3, 1, 5, 1, 2, 3];
  const expecteds = [
    [10, 7, 8, 8],
    [1, 2, 3, 4, 5],
    [5],
    [9],
    [4, 4, 4],
    [3, 3, 5, 5, 6, 7],
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = slidingWindowMaximum(inputs[i].slice(), ks[i]);
    check(number, arraysEqual(result, expecteds[i]), `Input: ${fmt(inputs[i])}, k=${ks[i]}`
      + ` | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  // Extra (Java): degenerate arguments return an empty array.
  number++;
  check(number, slidingWindowMaximum([], 3).length === 0 && slidingWindowMaximum([1, 2], 0).length === 0
    && slidingWindowMaximum([1, 2], 3).length === 0, "empty input, k <= 0 and k > n give an empty result");

  // Extra (Java): seeded random arrays match the brute-force oracle (including negatives and extremes).
  number++;
  const rng = new SeededRandom(71);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const nums = new Array(1 + rng.nextInt(20)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(9) - 4;
    }
    if (round % 50 === 0) {
      nums[0] = INT_MIN;
      nums[nums.length - 1] = INT_MAX;
    }
    const k = 1 + rng.nextInt(nums.length);
    if (!arraysEqual(slidingWindowMaximum(nums, k), slidingWindowMaximumBruteForce(nums, k))) {
      bad++;
    }
  }
  check(number, bad === 0, "1000 seeded random arrays match the brute-force oracle | Bad: " + bad);

  // Extra (Java): large input runs in linear time.
  number++;
  const n = 1000000;
  const big = new Array(n);
  for (let i = 0; i < n; i++) {
    big[i] = (i * 7919) % 10007;
  }
  const maxima = slidingWindowMaximum(big, 1000);
  const firstWindow = slidingWindowMaximumBruteForce(big.slice(0, 1000), 1000);
  const lastWindow = slidingWindowMaximumBruteForce(big.slice(n - 1000, n), 1000);
  check(number, maxima.length === n - 999 && maxima[0] === firstWindow[0] && maxima[maxima.length - 1] === lastWindow[0],
    n + " elements with a window of 1000 (first and last windows checked)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
