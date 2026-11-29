/*
 * This problem was asked by Facebook.
 *
 * Suppose you are given two lists of n points, one list p1, p2, ..., pn on
 * the line y = 0 and the other list q1, q2, ..., qn on the line y = 1.
 * Imagine a set of n line segments connecting each point pi to qi. Write an
 * algorithm to determine how many pairs of the line segments intersect.
 */

"use strict";

/**
 * Segments i and j cross exactly when their endpoints are in opposite order on the two lines:
 * (p[i] - p[j]) * (q[i] - q[j]) < 0. Sort the segments by their bottom point p; then a crossing pair is
 * precisely a pair whose top points q appear out of order, i.e. an inversion in the resulting q sequence.
 * Count inversions with merge sort (the same technique as CountInversions in this folder).
 *
 * Segments that share an endpoint (equal p or equal q) touch at that point; this is not counted as a
 * crossing. Ties in p are sorted by q so they never register as inversions, and the inversion count is
 * strict, so equal q's are not inversions either.
 *
 * Throws RangeError if the arrays have different lengths.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function countIntersections(p, q) {
  if (p.length !== q.length) {
    throw new RangeError("p and q must have the same length");
  }
  const n = p.length;
  const segments = [];
  for (let i = 0; i < n; i++) {
    segments.push([p[i], q[i]]);
  }
  segments.sort((a, b) => (a[0] !== b[0] ? (a[0] < b[0] ? -1 : 1) : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  const tops = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    tops[i] = segments[i][1];
  }
  return sortAndCount(tops, new Array(n).fill(0), 0, n);
}

/** Sorts values[from, to) using buffer as scratch space and returns the number of strict inversions inside it. */
function sortAndCount(values, buffer, from, to) {
  if (to - from <= 1) {
    return 0;
  }
  const mid = from + Math.trunc((to - from) / 2);
  let crossings = sortAndCount(values, buffer, from, mid) + sortAndCount(values, buffer, mid, to);
  let i = from;
  let j = mid;
  let k = from;
  while (i < mid && j < to) {
    if (values[i] <= values[j]) {
      buffer[k++] = values[i++];
    } else {
      buffer[k++] = values[j++];
      crossings += mid - i; // values[j] is below every remaining left value
    }
  }
  while (i < mid) {
    buffer[k++] = values[i++];
  }
  while (j < to) {
    buffer[k++] = values[j++];
  }
  for (let t = from; t < to; t++) {
    values[t] = buffer[t];
  }
  return crossings;
}

/** Independent oracle: test every pair of segments with the opposite-order condition (compared by sign). */
function countIntersectionsBruteForce(p, q) {
  const n = p.length;
  let count = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.sign(p[i] - p[j]) * Math.sign(q[i] - q[j]) < 0) {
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

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  // p = 1, 2, 3 and q = 3, 2, 1: every pair crosses (an X pattern and a third segment).
  let result = countIntersections([1, 2, 3], [3, 2, 1]);
  check(1, result === 3, `fully reversed, all 3 pairs cross | Expected: 3, Got: ${result}`);

  result = countIntersections([1, 2, 3], [1, 2, 3]);
  check(2, result === 0, `parallel segments | Expected: 0, Got: ${result}`);

  result = countIntersections([1, 2], [2, 1]);
  check(3, result === 1, `a single X | Expected: 1, Got: ${result}`);

  // Unsorted p: segments are (3 -> 1), (1 -> 2), (2 -> 3).
  // Pairs: (3,1)&(1,2) cross, (3,1)&(2,3) cross, (1,2)&(2,3) don't.
  result = countIntersections([3, 1, 2], [1, 2, 3]);
  check(4, result === 2, `unsorted bottom points | Expected: 2, Got: ${result}`);

  check(5, countIntersections([], []) === 0 && countIntersections([4], [9]) === 0,
    "zero or one segment | Expected: 0");

  // Shared endpoints: (1 -> 5), (1 -> 7) share the bottom point; (2 -> 7) shares the top with the second.
  result = countIntersections([1, 1, 2], [5, 7, 7]);
  check(6, result === 0, `segments that only meet at a shared endpoint do not count | Expected: 0, Got: ${result}`);

  const threw = throwsError(() => countIntersections([1, 2], [1]), RangeError);
  check(7, threw, "mismatched lengths raise RangeError (Java: IllegalArgumentException)");

  const rng = new Random(14);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const n = rng.nextInt(13);
    const p = new Array(n).fill(0);
    const q = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      p[i] = rng.nextInt(10);
    }
    for (let i = 0; i < n; i++) {
      q[i] = rng.nextInt(10);
    }
    if (countIntersections(p, q) !== countIntersectionsBruteForce(p, q)) {
      bad++;
    }
  }
  check(8, bad === 0, `500 seeded random inputs (ties included) match the O(n^2) oracle | Bad: ${bad}`);

  // Java-only: extreme int values must not overflow the pair comparison or the sort.
  const MIN_VALUE = -2147483648;
  const MAX_VALUE = 2147483647;
  const extreme = countIntersections([MIN_VALUE, MAX_VALUE, 0], [MAX_VALUE, MIN_VALUE, 0]);
  check(9, extreme === 3 && extreme === countIntersectionsBruteForce([MIN_VALUE, MAX_VALUE, 0], [MAX_VALUE, MIN_VALUE, 0]),
    `extreme int endpoints (MIN_VALUE / MAX_VALUE) do not overflow | Expected: 3, Got: ${extreme}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
