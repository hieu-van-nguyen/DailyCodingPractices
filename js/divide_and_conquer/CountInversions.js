/*
 * This problem was asked by Google.
 *
 * We can determine how "out of order" an array A is by counting the number
 * of inversions it has. Two elements A[i] and A[j] form an inversion if
 * A[i] > A[j] but i < j. That is, a smaller element appears after a larger
 * element.
 *
 * Given an array, count the number of inversions it has. Do this faster
 * than O(N^2) time.
 *
 * You may assume each element in the array is distinct.
 *
 * For example, a sorted list has zero inversions. The array
 * [2, 4, 1, 3, 5] has three inversions: (2, 1), (4, 1), and (4, 3). The
 * array [5, 4, 3, 2, 1] has ten inversions: every distinct pair forms an
 * inversion.
 */

"use strict";

/**
 * Modified merge sort: sorting the array is unavoidable already takes O(n log n), and every inversion is a pair
 * that gets "fixed" by some merge step. Whenever the merge takes an element from the right half before the left
 * half is exhausted, that right-half element is smaller than every remaining left-half element, so it
 * contributes one inversion per remaining left-half element. The input array is not modified. The count can be
 * up to n(n-1)/2 pairs (a Number is exact up to 2^53, far beyond any array that fits in memory). Equal elements
 * are not counted as inversions.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function countInversions(arr) {
  const work = arr.slice();
  const buffer = new Array(arr.length).fill(0);
  return sortAndCount(work, buffer, 0, work.length);
}

function sortAndCount(a, buffer, lo, hi) {
  if (hi - lo <= 1) {
    return 0;
  }
  const mid = (lo + hi) >>> 1;
  let total = sortAndCount(a, buffer, lo, mid) + sortAndCount(a, buffer, mid, hi);
  let i = lo;
  let j = mid;
  let k = lo;
  while (i < mid && j < hi) {
    if (a[i] <= a[j]) {
      buffer[k++] = a[i++];
    } else {
      buffer[k++] = a[j++];
      total += mid - i;
    }
  }
  while (i < mid) {
    buffer[k++] = a[i++];
  }
  while (j < hi) {
    buffer[k++] = a[j++];
  }
  for (let t = lo; t < hi; t++) {
    a[t] = buffer[t];
  }
  return total;
}

/** Independent O(n^2) oracle used only to cross-check small inputs. */
function countInversionsByBruteForce(arr) {
  let count = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] > arr[j]) {
        count++;
      }
    }
  }
  return count;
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

function runTests() {
  const inputs = [[2, 4, 1, 3, 5], [5, 4, 3, 2, 1], [1, 2, 3, 4, 5], [], [1], [2, 1]];
  const expecteds = [3, 10, 0, 0, 0, 1];
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = countInversions(inputs[i]);
    check(number, result === expecteds[i], `Input: [${inputs[i].join(", ")}] | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const original = [9, 3, 7, 1];
  const snapshot = original.slice();
  countInversions(original);
  check(number, arraysEqual(original, snapshot), "the input array is not reordered");

  number++;
  const rng = new Random(77);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const arr = new Array(rng.nextInt(30)).fill(0);
    for (let i = 0; i < arr.length; i++) {
      arr[i] = rng.nextInt(41) - 20;
    }
    if (countInversions(arr) !== countInversionsByBruteForce(arr)) {
      bad++;
    }
  }
  check(number, bad === 0, `500 seeded random arrays match the O(n^2) oracle | Mismatches: ${bad}`);

  number++;
  const n = 200000;
  const reversed = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    reversed[i] = n - i;
  }
  const pairs = (n * (n - 1)) / 2;
  check(number, countInversions(reversed) === pairs, `200000 reversed elements have n(n-1)/2 = ${pairs}`
    + " inversions (needs more than 32 bits)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
