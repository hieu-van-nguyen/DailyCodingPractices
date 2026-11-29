/*
 * This problem was asked by Etsy.
 *
 * Given an array of numbers N and an integer k, your task is to split N into
 * k partitions such that the maximum sum of any partition is minimized.
 * Return this sum.
 *
 * For example, given N = [5, 1, 2, 7, 3, 4] and k = 3, you should return 8,
 * since the optimal partition is [5, 1, 2], [7], [3, 4]
 */

"use strict";

/**
 * Binary search on the answer. The partitions are contiguous pieces of the array in order (as in the prompt's
 * example) and every piece is non-empty. For a candidate limit L, a greedy scan can tell whether the array
 * fits into at most k pieces each summing to at most L: start a new piece only when the next number would
 * push the current one past L. Feasibility only improves as L grows, so binary search the smallest feasible L
 * between max(nums) (a piece must hold the biggest number) and sum(nums) (one piece holds everything). Using
 * exactly k pieces is always possible whenever at most k are needed and k <= nums.length, because a piece can
 * be split without raising the maximum.
 *
 * Numbers must be non-negative integers; k must satisfy 1 <= k <= nums.length. Otherwise a RangeError is
 * thrown (Java: IllegalArgumentException). Sums are exact Numbers (a RangeError is thrown if a sum would
 * exceed 2^53 - 1).
 *
 * Time Complexity: O(n log(sum))
 * Space Complexity: O(1)
 */
function minLargestPartitionSum(nums, k) {
  if (k < 1 || k > nums.length) {
    throw new RangeError("k must be between 1 and the length of the array");
  }
  for (const x of nums) {
    if (x < 0) {
      throw new RangeError("numbers must be non-negative");
    }
  }

  let low = 0;
  let high = 0;
  for (const x of nums) {
    low = Math.max(low, x);
    high += x;
  }
  if (!Number.isSafeInteger(high)) {
    throw new RangeError("sum of the numbers is not a safe integer");
  }
  while (low < high) {
    const mid = low + Math.trunc((high - low) / 2);
    if (piecesNeeded(nums, mid) <= k) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}

function piecesNeeded(nums, limit) {
  let pieces = 1;
  let current = 0;
  for (const x of nums) {
    if (current + x > limit) {
      pieces++;
      current = x;
    } else {
      current += x;
    }
  }
  return pieces;
}

/** Independent oracle: best[j][i] = smallest possible maximum when the first i numbers form j pieces. */
function minLargestPartitionSumDp(nums, k) {
  const n = nums.length;
  const prefix = new Array(n + 1).fill(0);
  for (let i = 0; i < n; i++) {
    prefix[i + 1] = prefix[i] + nums[i];
  }

  const infinity = Infinity;
  const best = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(infinity));
  best[0][0] = 0;
  for (let j = 1; j <= k; j++) {
    for (let i = j; i <= n; i++) {
      for (let cut = j - 1; cut < i; cut++) {
        if (best[j - 1][cut] === infinity) {
          continue;
        }
        best[j][i] = Math.min(best[j][i], Math.max(best[j - 1][cut], prefix[i] - prefix[cut]));
      }
    }
  }
  return best[k][n];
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

/** Java Arrays.toString formatting. */
function fmt(arr) {
  return `[${arr.join(", ")}]`;
}

/** True when fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  const inputs = [
    [5, 1, 2, 7, 3, 4],
    [7, 2, 5, 10, 8],
    [1, 2, 3, 4, 5], // k = 1: one piece, the total
    [1, 2, 3, 4, 5], // k = 5: one number per piece, the maximum
    [1],
    [0, 0, 0],
    [10, 10, 10, 10],
    [1, 4, 4],
    [2, 3, 1, 2, 4, 3],
  ];
  const ks = [3, 2, 1, 5, 1, 2, 2, 3, 3];
  const expecteds = [8, 18, 15, 5, 1, 0, 20, 4, 6];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = minLargestPartitionSum(inputs[i], ks[i]);
    check(
      number,
      result === expecteds[i],
      `N=${fmt(inputs[i])}, k=${ks[i]} | Expected: ${expecteds[i]}, Got: ${result}`
    );
  }

  number++;
  const rng = new SeededRandom(63);
  const bad = [];
  for (let round = 0; round < 400; round++) {
    const nums = new Array(1 + rng.nextInt(9)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(16);
    }
    const k = 1 + rng.nextInt(nums.length);
    if (minLargestPartitionSum(nums, k) !== minLargestPartitionSumDp(nums, k)) {
      bad.push(`${fmt(nums)}, k=${k}`);
    }
  }
  check(number, bad.length === 0, `400 seeded random cases match the O(n^2 k) DP | Bad: ${fmt(bad)}`);

  const badNums = [
    [1, 2],
    [1, 2],
    [1, -2, 3],
  ];
  const badKs = [0, 3, 2];
  for (let i = 0; i < badNums.length; i++) {
    number++;
    const threw = throwsError(() => minLargestPartitionSum(badNums[i], badKs[i]), RangeError);
    check(number, threw, `N=${fmt(badNums[i])}, k=${badKs[i]} raises RangeError`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
