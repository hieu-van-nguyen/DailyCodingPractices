/*
 * This problem was asked by Amazon.
 *
 * Given a pivot x, and a list lst, partition the list into three parts.
 *
 * The first part contains all elements in lst that are less than x
 * The second part contains all elements in lst that are equal to x
 * The third part contains all elements in lst that are larger than x
 * Ordering within a part can be arbitrary.
 *
 * For example, given x = 10 and lst = [9, 12, 3, 5, 14, 10, 10], one
 * partition may be [9, 3, 5, 10, 10, 12, 14]
 *
 * (This is the same three-way partition as `SortColors`, generalized
 * from the fixed values 0/1/2 to an arbitrary pivot.)
 */

"use strict";

/**
 * Dutch national flag with three pointers: `lo` is the end of the "less than x" region, `hi` is the
 * start of the "greater than x" region, and `i` scans the unclassified middle. A smaller element is
 * swapped into the low region, a larger one into the high region (and NOT advanced past, since the swapped-in
 * element is still unclassified), and an equal one is left in place.
 *
 * Mutates `lst` in place and returns it.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function partitionAround(lst, x) {
  let lo = 0;
  let i = 0;
  let hi = lst.length - 1;
  while (i <= hi) {
    if (lst[i] < x) {
      swap(lst, lo, i);
      lo++;
      i++;
    } else if (lst[i] > x) {
      swap(lst, i, hi);
      hi--;
    } else {
      i++;
    }
  }
  return lst;
}

function swap(a, i, j) {
  const tmp = a[i];
  a[i] = a[j];
  a[j] = tmp;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Independent check: same multiset, and the three regions are in order. */
function isValidPartition(result, original, x) {
  const sortedResult = result.slice().sort((a, b) => a - b);
  const sortedOriginal = original.slice().sort((a, b) => a - b);
  if (!arraysEqual(sortedResult, sortedOriginal)) {
    return false;
  }
  let stage = 0; // 0: expecting < x, 1: expecting == x, 2: expecting > x
  for (const value of result) {
    const kind = value < x ? 0 : value === x ? 1 : 2;
    if (kind < stage) {
      return false;
    }
    stage = kind;
  }
  return true;
}

// --- Test Suite ---

// Seeded PRNG (mulberry32); Java's Random stream cannot be reproduced exactly.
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function toStr(a) {
  return `[${a.join(", ")}]`;
}

function runTests() {
  const pivots = [10, 5, 5, 5, 5, 0, 4, 7];
  const lists = [
    [9, 12, 3, 5, 14, 10, 10],
    [],
    [5, 5, 5],
    [1, 2, 3], // nothing equal or larger
    [9, 8, 7], // nothing smaller or equal
    [3, -1, 0, 2, -5, 0, 1], // negatives and zero pivot
    [4, 9, 1, 4, 9, 1, 4],
    [7],
  ];

  let number = 0;
  for (let i = 0; i < lists.length; i++) {
    number++;
    const lst = lists[i];
    const original = lst.slice();
    const result = partitionAround(lst, pivots[i]);
    const ok = result === lst && isValidPartition(result, original, pivots[i]);
    check(number, ok, `x=${pivots[i]}, lst=${toStr(original)} | Got: ${toStr(result)}`);
  }

  // Extra (Java): random arrays, including extreme values.
  number++;
  const rng = new Random(19);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const lst = new Array(rng.nextInt(20));
    for (let i = 0; i < lst.length; i++) {
      lst[i] = rng.nextInt(9) - 4;
    }
    const x = rng.nextInt(9) - 4;
    const original = lst.slice();
    if (!isValidPartition(partitionAround(lst, x), original, x)) {
      bad++;
    }
  }
  const extremes = [2147483647, -2147483648, 0, 2147483647, -2147483648];
  const extremesOriginal = extremes.slice();
  const extremesOk = isValidPartition(partitionAround(extremes, 0), extremesOriginal, 0);
  check(number, bad === 0 && extremesOk, `1000 seeded random arrays and extreme int values partition correctly | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
