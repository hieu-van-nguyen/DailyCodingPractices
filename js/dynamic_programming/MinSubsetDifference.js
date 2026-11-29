/*
 * This problem was asked by Microsoft.
 *
 * Given an array of positive integers, divide the array into two subsets
 * such that the difference between the sum of the subsets is as small as
 * possible.
 *
 * For example, given [5, 10, 15, 20, 25], return the sets {10, 25} and
 * {5, 15, 20}, which has a difference of 5, which is the smallest possible
 * difference.
 */

"use strict";

// Java's record Split(List<Integer> smaller, List<Integer> larger, long difference) is a plain object here:
// { smaller: number[], larger: number[], difference: number }.

/**
 * Subset-sum DP. If one subset has sum s, the other has total - s, and
 * the difference is total - 2s; so find the reachable s <= total / 2
 * that is largest. how.get(s) stores the index of the item whose
 * processing first made sum s reachable; the previous sum s - nums[i]
 * was reachable BEFORE item i, so walking back through how
 * uses each item at most once and recovers an actual subset.
 *
 * Returns { smaller, larger, difference }, each subset
 * listed in the original order. The split is one optimal answer; when
 * several exist, which one is returned is not specified. Elements must
 * be positive integers, otherwise RangeError. Sums are held in Numbers (exact up to 2^53).
 *
 * Time Complexity: O(n * total)
 * Space Complexity: O(total)
 */
function minSubsetDifference(nums) {
  for (const x of nums) {
    if (x <= 0) {
      throw new RangeError("all elements must be positive integers");
    }
  }

  let total = 0;
  for (const x of nums) {
    total += x;
  }
  const half = Math.trunc(total / 2);
  const how = new Map();
  how.set(0, -1);
  for (let i = 0; i < nums.length; i++) {
    const snapshot = Array.from(how.keys()); // sums reachable before item i
    for (const s of snapshot) {
      const newSum = s + nums[i];
      if (newSum <= half && !how.has(newSum)) {
        how.set(newSum, i);
      }
    }
  }

  let best = 0;
  for (const s of how.keys()) {
    best = Math.max(best, s);
  }
  const chosen = new Array(nums.length).fill(false);
  let s = best;
  while (s > 0) {
    const i = how.get(s);
    chosen[i] = true;
    s -= nums[i];
  }

  const smaller = [];
  const larger = [];
  for (let i = 0; i < nums.length; i++) {
    (chosen[i] ? smaller : larger).push(nums[i]);
  }
  return { smaller, larger, difference: total - 2 * best };
}

/** Independent oracle: try every subset. */
function minSubsetDifferenceBruteForce(nums) {
  let total = 0;
  for (const x of nums) {
    total += x;
  }
  let best = Infinity;
  for (let mask = 0; mask < 1 << nums.length; mask++) {
    let sum = 0;
    for (let k = 0; k < nums.length; k++) {
      if (((mask >> k) & 1) === 1) {
        sum += nums[k];
      }
    }
    best = Math.min(best, Math.abs(total - 2 * sum));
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
const arraysEqual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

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

function sum(list) {
  let total = 0;
  for (const x of list) {
    total += x;
  }
  return total;
}

function isPartition(nums, a, b) {
  const merged = [...a, ...b].sort((x, y) => x - y);
  const expected = nums.slice().sort((x, y) => x - y);
  return arraysEqual(merged, expected);
}

function show(r) {
  return `${listStr(r.smaller)}, ${listStr(r.larger)}, ${r.difference}`;
}

function runTests() {
  let nums = [5, 10, 15, 20, 25];
  let r = minSubsetDifference(nums);
  const sa = sum(r.smaller);
  const sb = sum(r.larger);
  let ok =
    r.difference === 5 &&
    isPartition(nums, r.smaller, r.larger) &&
    Math.min(sa, sb) === 35 &&
    Math.max(sa, sb) === 40 &&
    sb - sa === r.difference;
  check(1, ok, `prompt example: sums 35 and 40, difference 5 | Got: ${show(r)}`);

  r = minSubsetDifference([]);
  check(2, r.smaller.length === 0 && r.larger.length === 0 && r.difference === 0, `empty array | Got: ${show(r)}`);

  r = minSubsetDifference([7]);
  check(
    3,
    r.smaller.length === 0 && arraysEqual(r.larger, [7]) && r.difference === 7,
    `single element | Got: ${show(r)}`
  );

  r = minSubsetDifference([4, 4]);
  check(
    4,
    r.difference === 0 && arraysEqual(r.smaller, [4]) && arraysEqual(r.larger, [4]),
    `perfect split | Got: ${show(r)}`
  );

  nums = [1, 2, 3, 9];
  r = minSubsetDifference(nums);
  ok = r.difference === 3 && isPartition(nums, r.smaller, r.larger) && arraysEqual(r.larger, [9]);
  check(5, ok, `one huge element dominates | Got: ${show(r)}`);

  nums = [3, 1, 4, 2, 2];
  r = minSubsetDifference(nums);
  ok = r.difference === 0 && isPartition(nums, r.smaller, r.larger) && sum(r.smaller) === 6 && sum(r.larger) === 6;
  check(6, ok, `duplicates, perfect split to 6 and 6 | Got: ${show(r)}`);

  const invalid = [[1, -2], [0, 3]];
  for (let i = 0; i < invalid.length; i++) {
    const raised = throwsError(() => minSubsetDifference(invalid[i]), RangeError);
    check(7 + i, raised, `non-positive element ${listStr(invalid[i])} raises RangeError`);
  }

  const rng = new SeededRandom(6);
  const bad = [];
  for (let round = 0; round < 300; round++) {
    const arr = new Array(rng.nextInt(10)).fill(0);
    for (let i = 0; i < arr.length; i++) {
      arr[i] = 1 + rng.nextInt(12);
    }
    const s = minSubsetDifference(arr);
    if (
      s.difference !== minSubsetDifferenceBruteForce(arr) ||
      !isPartition(arr, s.smaller, s.larger) ||
      sum(s.larger) - sum(s.smaller) !== s.difference ||
      s.difference < 0
    ) {
      bad.push(listStr(arr));
    }
  }
  check(
    9,
    bad.length === 0,
    `300 seeded random arrays: optimal difference, valid partition | Bad: ${listStr(bad.slice(0, 2))}`
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
