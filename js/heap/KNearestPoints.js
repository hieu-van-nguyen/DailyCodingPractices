/*
 * This problem was asked by LinkedIn.
 *
 * Given a list of points, a central point, and an integer k, find the
 * nearest k points from the central point.
 *
 * For example, given the list of points [(0, 0), (5, 4), (3, 1)], the
 * central point (1, 2), and k = 2, return [(0, 0), (3, 1)].
 */

"use strict";

const LONG_MAX = 9223372036854775807n;
const LONG_MIN = -9223372036854775808n;

/** Minimal binary heap ordered by a comparator (smallest per comparator on top). */
class Heap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  size() {
    return this.items.length;
  }

  push(item) {
    const a = this.items;
    let k = a.length;
    a.push(item);
    while (k > 0) {
      const parent = (k - 1) >> 1;
      if (this.compare(item, a[parent]) >= 0) break;
      a[k] = a[parent];
      k = parent;
    }
    a[k] = item;
  }

  pop() {
    const a = this.items;
    if (a.length === 0) return undefined;
    const top = a[0];
    const last = a.pop();
    const n = a.length;
    if (n > 0) {
      let k = 0;
      const half = n >> 1;
      while (k < half) {
        let child = 2 * k + 1;
        if (child + 1 < n && this.compare(a[child], a[child + 1]) > 0) child++;
        if (this.compare(last, a[child]) <= 0) break;
        a[k] = a[child];
        k = child;
      }
      a[k] = last;
    }
    return top;
  }
}

function cmpBig(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Exact long arithmetic (BigInt) that throws RangeError like Math.*Exact when leaving the long range. */
function exactLong(value) {
  if (value > LONG_MAX || value < LONG_MIN) {
    throw new RangeError("long overflow");
  }
  return value;
}

/**
 * Squared Euclidean distance orders points identically to true distance, so no square roots are needed. A
 * bounded max-heap of size k (the k best seen so far, worst on top) is kept while scanning, which is faster
 * than a full sort when k is much smaller than n.
 *
 * Tie rule: points at equal distance are ordered by their position in the input (the index is part of the
 * key), so the result is deterministic. Results come back nearest first. If k >= points.length all points are
 * returned; k <= 0 returns an empty array. Points and the center are [x, y] pairs; the input is not modified
 * (the returned arrays are the input's point arrays).
 *
 * Coordinates are ints; distances are exact (BigInt emulating Java's long; RangeError is thrown, like
 * ArithmeticException from Math.*Exact, if a squared distance would exceed the long range, which needs
 * coordinates differing by more than about 2^31).
 *
 * Time Complexity: O(n log k)
 * Space Complexity: O(k)
 */
function kNearest(points, center, k) {
  if (k <= 0) {
    return [];
  }

  const cx = BigInt(center[0]);
  const cy = BigInt(center[1]);
  // Max-heap: the worst kept entry (largest distance, then latest index) is on top.
  const heap = new Heap((a, b) => -(cmpBig(a.distance, b.distance) || a.index - b.index));
  for (let index = 0; index < points.length; index++) {
    const dx = BigInt(points[index][0]) - cx;
    const dy = BigInt(points[index][1]) - cy;
    const distance = exactLong(exactLong(dx * dx) + exactLong(dy * dy));
    heap.push({ distance, index, point: points[index] });
    if (heap.size() > k) {
      heap.pop();
    }
  }

  const kept = heap.items.slice();
  kept.sort((a, b) => cmpBig(a.distance, b.distance) || a.index - b.index);
  return kept.map((entry) => entry.point);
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

/** Java-style Arrays.toString / deepToString formatting. */
function show(value) {
  if (Array.isArray(value)) return "[" + value.map(show).join(", ") + "]";
  return String(value);
}

function deepEquals(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => deepEquals(x, b[i]));
  }
  return a === b;
}

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed | 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function deepCopy(points) {
  return points.map((p) => p.slice());
}

function runTests() {
  const testCases = [
    [[[0, 0], [5, 4], [3, 1]], [1, 2], 2, [[0, 0], [3, 1]]],
    [[[0, 0], [5, 4], [3, 1]], [1, 2], 1, [[0, 0]]],
    [[[0, 0], [5, 4], [3, 1]], [1, 2], 3, [[0, 0], [3, 1], [5, 4]]],
    [[[0, 0], [5, 4], [3, 1]], [1, 2], 10, [[0, 0], [3, 1], [5, 4]]], // k larger than n
    [[[0, 0], [5, 4], [3, 1]], [1, 2], 0, []],
    [[], [0, 0], 3, []],
    [[[1, 0], [0, 1], [-1, 0], [5, 5]], [0, 0], 2, [[1, 0], [0, 1]]],
    [[[0, 0], [0, 0], [9, 9]], [0, 0], 2, [[0, 0], [0, 0]]], // duplicate points
    [[[-3, -4], [3, 4], [1, 1]], [0, 0], 1, [[1, 1]]], // negative coordinates
  ];

  let number = 0;
  for (const [points, center, k, expected] of testCases) {
    number++;
    const snapshot = deepCopy(points);
    const result = kNearest(points, center, k);
    const ok = deepEquals(result, expected) && deepEquals(points, snapshot);
    check(
      number,
      ok,
      `center=${show(center)}, k=${k}, points=${show(points)} | Expected: ${show(expected)}, Got: ${show(result)}`
    );
  }

  number++;
  const INT_MAX = 2147483647;
  const INT_MIN = -2147483648;
  const extreme = [[INT_MAX, INT_MAX], [INT_MIN, 0], [1, 1]];
  const nearest = kNearest(extreme, [0, 0], 2);
  check(
    number,
    deepEquals(nearest, [[1, 1], [INT_MIN, 0]]),
    `extreme int coordinates are handled with exact long distances | Got: ${show(nearest)}`
  );

  number++;
  const rng = new Random(77);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const points = Array.from({ length: rng.nextInt(30) }, () => null);
    for (let i = 0; i < points.length; i++) {
      points[i] = [rng.nextInt(11) - 5, rng.nextInt(11) - 5];
    }
    const center = [rng.nextInt(11) - 5, rng.nextInt(11) - 5];
    const k = rng.nextInt(35) - 2;
    // Oracle: stable full sort by squared distance.
    const order = points.map((_, i) => i);
    const dist = (i) => (points[i][0] - center[0]) ** 2 + (points[i][1] - center[1]) ** 2;
    order.sort((a, b) => dist(a) - dist(b));
    const expectedSize = Math.max(0, Math.min(k, points.length));
    const expected = [];
    for (let i = 0; i < expectedSize; i++) {
      expected.push(points[order[i]]);
    }
    if (!deepEquals(kNearest(points, center, k), expected)) {
      bad++;
    }
  }
  check(number, bad === 0, `500 seeded random point sets match a stable full sort | Mismatches: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
