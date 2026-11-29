/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers, find the length of the longest increasing
 * subsequence in the array. The subsequence does not necessarily have to
 * be contiguous.
 *
 * For example, given the array [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3,
 * 11, 7, 15], the longest increasing subsequence has length 6: it is
 * 0, 2, 6, 9, 11, 15.
 *
 * This problem was asked by Facebook.
 *
 * Describe an algorithm to compute the longest increasing subsequence of an array of numbers in O(n log n) time.
 */

"use strict";

/** First index in tails[0..size) whose value is >= num (Python's bisect_left), or size if there is none. */
function bisectLeft(tails, size, num) {
  let low = 0;
  let high = size;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (tails[mid] < num) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
}

/**
 * Patience-sorting approach: maintain `tails`, where tails[k] is the smallest possible tail value of any
 * increasing subsequence of length k + 1 found so far. For each new number, binary search for the first tail
 * >= num and overwrite it (extending that subsequence length's best tail downward, which keeps future
 * extensions easier); if num is larger than every tail, it extends the longest subsequence found so far by
 * one. The final length of `tails` is the answer.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function longestIncreasingSubsequence(nums) {
  const tails = new Array(nums.length).fill(0);
  let size = 0;
  for (const num of nums) {
    const index = bisectLeft(tails, size, num);
    tails[index] = num;
    if (index === size) {
      size++;
    }
  }
  return size;
}

/**
 * The O(n log n) algorithm above, extended to return an actual longest strictly increasing subsequence rather
 * than only its length. Besides `tails` (the smallest tail value for each length) it keeps
 * - tailIndex[k]: the position in nums of the element currently ending the best subsequence of length k + 1;
 * - previous[i]: the position of the element just before nums[i] in the best subsequence ending at i
 *   (-1 when there is none).
 *
 * Each number is placed by binary search (bisect-left, which makes the subsequence strictly increasing); its
 * predecessor is the tail of the next shorter length. Following the previous links back from the last tail
 * yields the subsequence.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function longestIncreasingSubsequenceItems(nums) {
  const n = nums.length;
  const tails = new Array(n).fill(0);
  const tailIndex = new Array(n).fill(0);
  const previous = new Array(n).fill(0);
  let size = 0;
  for (let i = 0; i < n; i++) {
    const k = bisectLeft(tails, size, nums[i]);
    tails[k] = nums[i];
    tailIndex[k] = i;
    if (k === size) {
      size++;
    }
    previous[i] = k > 0 ? tailIndex[k - 1] : -1;
  }
  const result = new Array(size).fill(0);
  let i = size > 0 ? tailIndex[size - 1] : -1;
  for (let pos = size - 1; pos >= 0; pos--) {
    result[pos] = nums[i];
    i = previous[i];
  }
  return result;
}

/** Independent oracle: the O(n^2) dynamic programme (length of the best subsequence ending at each position). */
function longestIncreasingSubsequenceQuadratic(nums) {
  const best = new Array(nums.length).fill(1);
  let answer = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i]) {
        best[i] = Math.max(best[i], best[j] + 1);
      }
    }
    answer = Math.max(answer, best[i]);
  }
  return answer;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function str(arr) {
  return `[${arr.join(", ")}]`;
}

/** Small seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class Random {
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

function strictlyIncreasing(items) {
  for (let i = 1; i < items.length; i++) {
    if (items[i - 1] >= items[i]) {
      return false;
    }
  }
  return true;
}

function isSubsequence(items, nums) {
  let pos = 0;
  for (const num of nums) {
    if (pos < items.length && items[pos] === num) {
      pos++;
    }
  }
  return pos === items.length;
}

function runTests() {
  const MAX_VALUE = 2147483647;
  const MIN_VALUE = -2147483648;
  const inputs = [
    [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15],
    [],
    [5],
    [5, 4, 3, 2, 1],          // strictly decreasing
    [1, 2, 3, 4, 5],          // strictly increasing
    [10, 9, 2, 5, 3, 7, 101, 18],  // classic example -> [2,3,7,101] or [2,3,7,18]
  ];
  const expecteds = [6, 0, 1, 1, 5, 4];
  for (let i = 0; i < inputs.length; i++) {
    const result = longestIncreasingSubsequence(inputs[i]);
    check(i + 1, result === expecteds[i], `nums=${str(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  // --- second prompt: the O(n log n) algorithm, with the subsequence itself ---
  const sequence = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
  let items = longestIncreasingSubsequenceItems(sequence);
  let ok = items.length === 6 && strictlyIncreasing(items) && isSubsequence(items, sequence);
  check(7, ok, `second prompt: an actual longest increasing subsequence (length 6) is returned in O(n log n) | Got: ${str(items)}`);

  const decreasing = longestIncreasingSubsequenceItems([3, 2, 1]);
  ok = longestIncreasingSubsequenceItems([]).length === 0
    && arraysEqual(longestIncreasingSubsequenceItems([7]), [7])
    && (arraysEqual(decreasing, [3]) || arraysEqual(decreasing, [2]) || arraysEqual(decreasing, [1]))
    && arraysEqual(longestIncreasingSubsequenceItems([2, 2, 2]), [2])
    && arraysEqual(longestIncreasingSubsequenceItems([1, 2, 3]), [1, 2, 3]);
  check(8, ok, "empty, single, decreasing, equal and increasing inputs (strictly increasing, so equal values do not chain)");

  const rng = new Random(364);
  let bad = 0;
  let firstBad = "[]";
  for (let round = 0; round < 2000; round++) {
    const nums = new Array(rng.nextInt(15)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(17) - 8;
    }
    const found = longestIncreasingSubsequenceItems(nums);
    const expected = longestIncreasingSubsequenceQuadratic(nums);
    if (found.length !== expected || found.length !== longestIncreasingSubsequence(nums)
      || !strictlyIncreasing(found) || !isSubsequence(found, nums)) {
      if (bad === 0) {
        firstBad = str(nums);
      }
      bad++;
    }
  }
  check(9, bad === 0, "2000 seeded random arrays: the subsequence is strictly increasing, really occurs in the "
    + `array, and has the optimal length from the O(n^2) oracle | Bad: ${firstBad}`);

  const big = new Array(200000).fill(0);
  for (let i = 0; i < big.length; i++) {
    big[i] = (i * 7919) % 100003;
  }
  items = longestIncreasingSubsequenceItems(big);
  check(10, items.length === longestIncreasingSubsequence(big) && strictlyIncreasing(items)
    && isSubsequence(items, big), `200000 elements in O(n log n) | Length ${items.length}`);

  // Extreme values must order correctly (no subtraction-based comparison that could overflow).
  const extremes = [MAX_VALUE, MIN_VALUE, 0, MAX_VALUE, MIN_VALUE];
  check(11, longestIncreasingSubsequence(extremes) === 3
    && arraysEqual(longestIncreasingSubsequenceItems(extremes), [MIN_VALUE, 0, MAX_VALUE]),
  `extreme int values compare correctly | Got: ${str(longestIncreasingSubsequenceItems(extremes))}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
