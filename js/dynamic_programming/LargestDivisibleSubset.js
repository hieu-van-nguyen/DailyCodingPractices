/*
 * This problem was asked by Google.
 *
 * Given a set of distinct positive integers, find the largest subset such
 * that every pair of elements in the subset (i, j) satisfies either
 * i % j = 0 or j % i = 0.
 *
 * For example, given the set [3, 5, 10, 20, 21], you should return
 * [5, 10, 20]. Given [1, 3, 6, 24], return [1, 3, 6, 24]
 */

"use strict";

/**
 * Sort ascending. If a < b < c with a | b and b | c then a | c, so divisibility is transitive along a
 * sorted chain, and it is enough to check each new element only against the last one chosen. That makes
 * this a longest-chain DP: size[i] = longest valid subset ending with sorted[i] = 1 + max(size[j]) over
 * j < i with sorted[i] % sorted[j] == 0, with `parent` links to rebuild the subset.
 *
 * Returns the subset in ascending order; if several subsets are tied for largest, one of them is
 * returned. An empty input gives an empty array. Elements must be distinct positive integers
 * (RangeError if any element is not positive). The input array is not modified.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 */
function largestDivisibleSubset(nums) {
  for (const x of nums) {
    if (x <= 0) {
      throw new RangeError("all elements must be positive integers");
    }
  }

  const ordered = nums.slice().sort((a, b) => a - b);
  const n = ordered.length;
  if (n === 0) {
    return [];
  }

  const size = new Array(n).fill(1);
  const parent = new Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (ordered[i] % ordered[j] === 0 && size[j] + 1 > size[i]) {
        size[i] = size[j] + 1;
        parent[i] = j;
      }
    }
  }

  let end = 0;
  for (let i = 1; i < n; i++) {
    if (size[i] > size[end]) {
      end = i;
    }
  }
  const subset = [];
  while (end !== -1) {
    subset.push(ordered[end]);
    end = parent[end];
  }
  subset.reverse();
  return subset;
}

function pairwiseDivisible(values) {
  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      const a = values[i];
      const b = values[j];
      if (a % b !== 0 && b % a !== 0) {
        return false;
      }
    }
  }
  return true;
}

/** Independent oracle: size of the largest subset (by bitmask) whose pairs all divide one another. */
function largestDivisibleSubsetSizeBruteForce(nums) {
  const n = nums.length;
  let best = 0;
  for (let mask = 0; mask < (1 << n); mask++) {
    const chosen = [];
    for (let i = 0; i < n; i++) {
      if (((mask >> i) & 1) === 1) {
        chosen.push(nums[i]);
      }
    }
    if (pairwiseDivisible(chosen)) {
      best = Math.max(best, chosen.length);
    }
  }
  return best;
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
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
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

/** Fisher-Yates shuffle, like Collections.shuffle(list, rng). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    [list[i - 1], list[j]] = [list[j], list[i - 1]];
  }
}

function valid(subset, nums) {
  const source = new Set(nums);
  return subset.every((x) => source.has(x)) && new Set(subset).size === subset.length && pairwiseDivisible(subset);
}

function runTests() {
  let result = largestDivisibleSubset([3, 5, 10, 20, 21]);
  check(1, arraysEqual(result, [5, 10, 20]), `prompt example | Expected: [5, 10, 20], Got: ${str(result)}`);

  result = largestDivisibleSubset([1, 3, 6, 24]);
  check(2, arraysEqual(result, [1, 3, 6, 24]), `prompt example, every element | Expected: [1, 3, 6, 24], Got: ${str(result)}`);

  check(3, largestDivisibleSubset([]).length === 0, "empty input");
  check(4, arraysEqual(largestDivisibleSubset([7]), [7]), "single element");

  result = largestDivisibleSubset([24, 6, 1, 3]);
  check(5, arraysEqual(result, [1, 3, 6, 24]), `unsorted input | Got: ${str(result)}`);

  result = largestDivisibleSubset([4, 6, 9, 14]);
  check(6, result.length === 1 && [4, 6, 9, 14].includes(result[0]),
    `no pair divides: any single element | Got: ${str(result)}`);

  result = largestDivisibleSubset([2, 3, 4, 8, 9, 27]);
  check(7, (arraysEqual(result, [2, 4, 8]) || arraysEqual(result, [3, 9, 27])) && result.length === 3,
    `two tied chains: one of them | Got: ${str(result)}`);

  check(8, throwsError(() => largestDivisibleSubset([0, 2]), RangeError),
    "non-positive element raises RangeError");

  const rng = new Random(24);
  const bad = [];
  for (let round = 0; round < 300; round++) {
    const pool = [];
    for (let v = 1; v <= 30; v++) {
      pool.push(v);
    }
    shuffle(pool, rng);
    const nums = new Array(rng.nextInt(10)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = pool[i];
    }
    const subset = largestDivisibleSubset(nums);
    if (!valid(subset, nums) || subset.length !== largestDivisibleSubsetSizeBruteForce(nums)) {
      bad.push(`${str(nums)} -> ${str(subset)}`);
    }
  }
  check(9, bad.length === 0, `300 seeded random sets: valid subset of the maximum size | Bad: ${str(bad.slice(0, 2))}`);

  const unchanged = [24, 6, 1, 3];
  largestDivisibleSubset(unchanged);
  check(10, arraysEqual(unchanged, [24, 6, 1, 3]), "the input array is not modified");

  if (failures > 0) process.exitCode = 1;
}

runTests();
