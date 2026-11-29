/*
 * This problem was asked by Facebook.
 *
 * Given an array of numbers of length N, find both the minimum and maximum
 * using less than 2 * (N - 2) comparisons
 */

"use strict";

/** The smallest and the largest element found. */
class MinMax {
  constructor(min, max) {
    this.min = min;
    this.max = max;
  }
}

/**
 * Finds the minimum and maximum of a list, processing the elements in PAIRS. Comparing the two members of a pair
 * first tells which is the smaller and which the larger; only the smaller can set a new minimum and only the
 * larger a new maximum, so a pair costs 3 comparisons instead of the 4 that testing each element against both
 * extremes would take. (An odd length starts from the first element as both extremes; an even length starts from
 * the first pair's single comparison.) The total is ceil(3N / 2) - 2 comparisons.
 *
 * Only "less than" (comparator(a, b) < 0) is used, so every comparison made is counted by a caller
 * who wraps the comparator in a counting one (see the tests).
 *
 * About the prompt's bound: ceil(3N/2) - 2 is below 2(N - 2) only from N = 6 on. For N <= 5 the prompt's
 * bound (2 or less for N = 3, and so on) is smaller than what any algorithm can achieve, since finding both
 * extremes needs at least ceil(3N/2) - 2 comparisons in the worst case.
 *
 * Two forms (the Java overloads):
 *  - findMinMax(nums, comparator) returns a MinMax {min, max}.
 *  - findMinMax(nums) is the int-array convenience version: numeric order, returns [minimum, maximum].
 * An empty list throws RangeError in both forms.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function findMinMax(nums, comparator) {
  if (comparator === undefined) {
    const result = findMinMax(nums, (a, b) => (a < b ? -1 : a > b ? 1 : 0));
    return [result.min, result.max];
  }

  const n = nums.length;
  if (n === 0) {
    throw new RangeError("array is empty");
  }

  let smallest;
  let largest;
  let start;
  if (n % 2 === 1) {
    smallest = nums[0];
    largest = nums[0];
    start = 1;
  } else {
    if (comparator(nums[1], nums[0]) < 0) {
      smallest = nums[1];
      largest = nums[0];
    } else {
      smallest = nums[0];
      largest = nums[1];
    }
    start = 2;
  }

  for (let i = start; i < n; i += 2) {
    const a = nums[i];
    const b = nums[i + 1];
    let low;
    let high;
    if (comparator(a, b) < 0) {
      low = a;
      high = b;
    } else {
      low = b;
      high = a;
    }
    if (comparator(low, smallest) < 0) {
      smallest = low;
    }
    if (comparator(largest, high) < 0) {
      largest = high;
    }
  }
  return new MinMax(smallest, largest);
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

function fmt(arr) {
  return `[${arr.join(", ")}]`;
}

/** Counts every comparison made through the comparators it hands out (the Python 'Counted' class). */
let comparisons = 0;

function counting() {
  return (a, b) => {
    comparisons++;
    return a < b ? -1 : a > b ? 1 : 0;
  };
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

function runTests() {
  const inputs = [[3, 1, 4, 1, 5, 9, 2, 6], [7], [2, 1], [5, 5, 5], [-3, -8, 0, 12, -1], [1, 2, 3, 4, 5, 6, 7],
    [7, 6, 5, 4, 3, 2, 1]];
  const expected = [[1, 9], [7, 7], [1, 2], [5, 5], [-8, 12], [1, 7], [1, 7]];

  let number = 0;
  for (let c = 0; c < inputs.length; c++) {
    number++;
    const result = findMinMax(inputs[c]);
    check(number, arraysEqual(result, expected[c]),
      `nums=${fmt(inputs[c])} | Expected: ${fmt(expected[c])}, Got: ${fmt(result)}`);
  }

  const rng = new Random(54);
  number++;
  const bad = [];
  for (let n = 1; n < 60; n++) {
    for (let rep = 0; rep < 5; rep++) {
      const nums = [];
      let min = 2147483647;
      let max = -2147483648;
      for (let i = 0; i < n; i++) {
        const v = rng.nextInt(41) - 20;
        nums.push(v);
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
      comparisons = 0;
      const result = findMinMax(nums, counting());
      const used = comparisons;
      const ceilBound = Math.trunc((3 * n + 1) / 2) - 2;
      if (result.min !== min || result.max !== max || used !== ceilBound) {
        bad.push(`(${n}, ${used}, ${ceilBound})`);
      }
    }
  }
  check(number, bad.length === 0,
    `N = 1..59: correct extremes using exactly ceil(3N/2) - 2 comparisons | Bad: ${fmt(bad.slice(0, 3))}`);

  number++;
  const badN = [];
  for (let n = 6; n < 200; n++) {
    const nums = [];
    for (let i = 0; i < n; i++) {
      nums.push(rng.nextDouble());
    }
    comparisons = 0;
    findMinMax(nums, counting());
    if (!(comparisons < 2 * (n - 2))) {
      badN.push(n);
    }
  }
  check(number, badN.length === 0,
    `the prompt's bound (< 2(N - 2)) holds for every N from 6 to 199 | Bad: ${fmt(badN.slice(0, 3))}`);

  number++;
  const small = [];
  let ok = true;
  for (let n = 1; n < 6; n++) {
    const nums = [];
    for (let i = 0; i < n; i++) {
      nums.push(i);
    }
    comparisons = 0;
    findMinMax(nums, counting());
    const bound = 2 * (n - 2);
    small.push(`${n}=(${comparisons}, ${bound})`);
    if (bound > 0 && comparisons < bound) {
      ok = false;
    }
  }
  check(number, ok, `for N = 1..5 the prompt's bound cannot be met (used, bound): {${small.join(", ")}}`);

  number++;
  check(number, throwsError(() => findMinMax([]), RangeError), "empty list raises RangeError (IllegalArgument)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
