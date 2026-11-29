/*
 * This problem was asked by Facebook.
 *
 * Given a list of strictly positive integers, partition the list into 3 contiguous partitions which each sum up to the same value. If not possible, return null.
 *
 * For example, given the following list:
 *
 * ```python
 * [3, 5, 8, 0, 8]
 * ```
 *
 * Return the following 3 partitions:
 *
 * ```python
 * [[3, 5],
 *  [8, 0],
 *  [8]]
 * ```
 *
 * Which each add up to 8.
 */

"use strict";

/**
 * One third of the total, T, must be a whole number, and the first partition ends where the running (prefix) sum
 * reaches T and the second where it reaches 2T; the rest then sums to T automatically. Scan once, recording the
 * LAST index at which the prefix sum equals T and the last one at which it equals 2T. Taking the last cut points
 * keeps any zeros with the partition before them, which is how the prompt's answer is laid out ([8, 0] rather
 * than [8] and [0, 8]). With a positive total the prefix sums never decrease, so the first cut always lies before
 * the second, and because the grand total 3T exceeds 2T there is always something left for the third partition.
 *
 * The prompt says "strictly positive" but its own example contains a 0, so non-negative integers are
 * accepted (negative numbers throw RangeError). When the whole array sums to zero (all zeros) any
 * three non-empty parts work; the first two elements and the rest are returned, if there are at least three
 * elements. Otherwise returns `null` (the prompt's "null"), including arrays shorter than
 * three, where three non-empty partitions cannot exist.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the returned slices
 */
function partitionInThree(nums) {
  for (const x of nums) {
    if (x < 0) {
      throw new RangeError("nums must be non-negative integers");
    }
  }
  const n = nums.length;
  let total = 0;
  for (const x of nums) {
    total += x;
  }
  if (n < 3 || total % 3 !== 0) {
    return null;
  }
  const target = total / 3;
  if (target === 0) {
    return [nums.slice(0, 1), nums.slice(1, 2), nums.slice(2, n)];
  }
  let firstCut = -1;
  let secondCut = -1;
  let running = 0;
  for (let index = 0; index < n; index++) {
    running += nums[index];
    if (running === target) {
      firstCut = index;
    } else if (running === 2 * target) {
      secondCut = index;
    }
  }
  if (firstCut === -1 || secondCut === -1) {
    return null;
  }
  return [nums.slice(0, firstCut + 1), nums.slice(firstCut + 1, secondCut + 1), nums.slice(secondCut + 1, n)];
}

function sum(nums, from, to) {
  let s = 0;
  for (let i = from; i < to; i++) {
    s += nums[i];
  }
  return s;
}

/** Independent oracle: try every pair of cut points. */
function canPartitionByBruteForce(nums) {
  const n = nums.length;
  for (let i = 1; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = sum(nums, 0, i);
      if (a === sum(nums, i, j) && a === sum(nums, j, n)) {
        return true;
      }
    }
  }
  return false;
}

// --- Test Suite ---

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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Structural equality of two lists of lists (or both null). */
function listsEqual(a, b) {
  if (a === null || b === null) return a === b;
  return a.length === b.length && a.every((part, i) => arraysEqual(part, b[i]));
}

function fmt(a) {
  return `[${a.join(", ")}]`;
}

function fmtLists(l) {
  return l === null ? "null" : `[${l.map(fmt).join(", ")}]`;
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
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

/** Null, or exactly three non-empty contiguous parts of equal sum that concatenate back to nums. */
function valid(nums, result) {
  if (result === null) {
    return true;
  }
  if (result.length !== 3) {
    return false;
  }
  const joined = [];
  const sums = [0, 0, 0];
  for (let p = 0; p < 3; p++) {
    if (result[p].length === 0) {
      return false;
    }
    for (const x of result[p]) {
      sums[p] += x;
    }
    joined.push(...result[p]);
  }
  return sums[0] === sums[1] && sums[1] === sums[2] && arraysEqual(joined, nums);
}

function runTests() {
  const result = partitionInThree([3, 5, 8, 0, 8]);
  check(
    1,
    result !== null && listsEqual(result, [[3, 5], [8, 0], [8]]),
    `prompt example | Got: ${fmtLists(result)}`
  );

  const inputs = [
    [1, 1, 1], [1, 2, 3], [2, 2, 2, 2], [], [9], [3, 3],
    [1, 2, 1, 2, 1, 2], [6, 3, 4, 5], [6, 3, 3, 6], [4, 4, 4], [1, 1, 2, 0, 2],
    [0, 0, 0], [0, 0, 0, 0, 0], [0, 5, 0, 5, 0, 5, 0],
    [5, 5, 5, 5, 5, 5, 5, 5, 5],
  ];
  const expected = [
    [[1], [1], [1]], null, null, null, null, null,
    [[1, 2], [1, 2], [1, 2]], null, [[6], [3, 3], [6]], [[4], [4], [4]], [[1, 1], [2, 0], [2]],
    [[0], [0], [0]], [[0], [0], [0, 0, 0]], [[0, 5, 0], [5, 0], [5, 0]],
    [[5, 5, 5], [5, 5, 5], [5, 5, 5]],
  ];
  let number = 1;
  for (let c = 0; c < inputs.length; c++) {
    number++;
    const nums = inputs[c];
    const got = partitionInThree(nums);
    const want = expected[c];
    const same = listsEqual(want, got);
    const ok = same && valid(nums, got) && (got !== null) === canPartitionByBruteForce(nums);
    check(number, ok, `${fmt(nums)} | Expected: ${fmtLists(want)}, Got: ${fmtLists(got)}`);
  }

  number++;
  const errors = [];
  // Python also rejects floats / bools / strings; those are not covered here, so only negatives remain.
  const badInputs = [[1, -1, 2], [-5, 1, 1], [1, 1, -1], [0, 0, -2147483648]];
  for (const bad of badInputs) {
    if (!throwsError(() => partitionInThree(bad), RangeError)) {
      errors.push(fmt(bad));
    }
  }
  check(number, errors.length === 0, `negative values raise IllegalArgumentException (RangeError) | Accepted: ${fmt(errors)}`);

  number++;
  const rng = new Random(198);
  const badLists = [];
  let found = 0;
  for (let round = 0; round < 3000; round++) {
    const nums = new Array(rng.nextInt(12));
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(5);
    }
    const got = partitionInThree(nums);
    if (got !== null) {
      found++;
    }
    if (!valid(nums, got) || (got !== null) !== canPartitionByBruteForce(nums)) {
      badLists.push(fmt(nums));
    }
  }
  check(
    number,
    badLists.length === 0 && found > 100,
    `3000 seeded random lists with zeros (${found} partitionable): possible/impossible matches brute force over all cut pairs and each answer is three non-empty contiguous equal-sum parts | Bad: ${fmt(badLists.slice(0, 2))}`
  );

  number++;
  const big = new Array(300000).fill(0);
  for (let i = 0; i < big.length; i += 2) {
    big[i] = 1;
    big[i + 1] = 2;
  }
  const bigResult = partitionInThree(big);
  check(
    number,
    bigResult !== null &&
      bigResult[0].length === 100000 &&
      bigResult[1].length === 100000 &&
      bigResult[2].length === 100000,
    "300000 numbers in one pass"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
