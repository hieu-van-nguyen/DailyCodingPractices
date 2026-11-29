/*
 * This problem was asked by Facebook.
 *
 * Given an array of numbers of length N, find both the minimum and maximum
 * using less than 2 * (N - 2) comparisons
 */

export {};

/** The smallest and the largest element found. */
class MinMax<T> {
  readonly min: T;
  readonly max: T;

  constructor(min: T, max: T) {
    this.min = min;
    this.max = max;
  }
}

type Comparator<T> = (a: T, b: T) => number;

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
 * Returns the (min, max) pair; an empty list throws an Error.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function findMinMaxGeneric<T>(nums: readonly T[], comparator: Comparator<T>): MinMax<T> {
  const n = nums.length;
  if (n === 0) {
    throw new Error("array is empty");
  }

  let smallest: T;
  let largest: T;
  let start: number;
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
    let low: T;
    let high: T;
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

/**
 * Overloaded entry point (Java had two overloads): `findMinMax(list, comparator)` is the generic version;
 * `findMinMax(numbers)` is the convenience version for a number array: returns [minimum, maximum]; an empty
 * array throws an Error. Same algorithm and comparison count as the generic version.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function findMinMax<T>(nums: readonly T[], comparator: Comparator<T>): MinMax<T>;
function findMinMax(nums: readonly number[]): number[];
function findMinMax<T>(nums: readonly T[], comparator?: Comparator<T>): MinMax<T> | number[] {
  if (comparator !== undefined) {
    return findMinMaxGeneric(nums, comparator);
  }
  const result = findMinMaxGeneric(nums as readonly number[], (a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return [result.min, result.max];
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(arr: readonly unknown[]): string {
  return `[${arr.join(", ")}]`;
}

function sameArray(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Counts every comparison made through the comparators it hands out (the Python 'Counted' class). */
let comparisons = 0;

function counting(): Comparator<number> {
  return (a, b) => {
    comparisons++;
    return a < b ? -1 : a > b ? 1 : 0;
  };
}

function main(): void {
  const inputs: number[][] = [[3, 1, 4, 1, 5, 9, 2, 6], [7], [2, 1], [5, 5, 5], [-3, -8, 0, 12, -1], [1, 2, 3, 4, 5, 6, 7],
    [7, 6, 5, 4, 3, 2, 1]];
  const expected: number[][] = [[1, 9], [7, 7], [1, 2], [5, 5], [-8, 12], [1, 7], [1, 7]];

  let number = 0;
  for (let c = 0; c < inputs.length; c++) {
    number++;
    const result = findMinMax(inputs[c]);
    check(number, sameArray(result, expected[c]), `nums=${fmt(inputs[c])} | Expected: ${fmt(expected[c])}, Got: ${fmt(result)}`);
  }

  const rng = mulberry32(54);
  number++;
  const bad: string[] = [];
  for (let n = 1; n < 60; n++) {
    for (let rep = 0; rep < 5; rep++) {
      const nums: number[] = [];
      let min = Infinity;
      let max = -Infinity;
      for (let i = 0; i < n; i++) {
        const v = nextInt(rng, 41) - 20;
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
  const badN: number[] = [];
  for (let n = 6; n < 200; n++) {
    const nums: number[] = [];
    for (let i = 0; i < n; i++) {
      nums.push(rng());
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
  const small: string[] = [];
  let ok = true;
  for (let n = 1; n < 6; n++) {
    const nums: number[] = [];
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
  let threw = false;
  try {
    findMinMax([]);
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(number, threw, "empty list raises an Error");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
