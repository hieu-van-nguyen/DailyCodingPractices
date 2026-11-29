/*
 * This problem was asked by VMware.
 *
 * The skyline of a city is composed of several buildings of various widths
 * and heights, possibly overlapping one another when viewed from a distance.
 * We can represent the buildings using an array of (left, right, height)
 * tuples, which tell us where on an imaginary x-axis a building begins and
 * ends, and how tall it is. The skyline itself can be described by a list of
 * (x, height) tuples, giving the locations at which the height visible to a
 * distant observer changes, and each new height.
 *
 * Given an array of buildings as described above, create a function that
 * returns the skyline.
 *
 * For example, suppose the input consists of the buildings [(0, 15, 3), (4,
 * 11, 5), (19, 23, 4)]. In aggregate, these buildings would create a skyline
 * that looks like the one below.
 *
 *      ______
 *     |      |        ___
 *  ___|      |___    |   |
 * |   |   B  |   |   | C |
 * | A |      | A |   |   |
 * |   |      |   |   |   |
 * ------------------------
 *
 * As a result, your function should return [(0, 3), (4, 5), (11, 3), (15, 0),
 * (19, 4), (23, 0)]
 */

"use strict";

/** Minimal binary heap ordered by a comparator (smallest per comparator on top). */
class Heap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  isEmpty() {
    return this.items.length === 0;
  }

  peek() {
    return this.items.length === 0 ? null : this.items[0];
  }

  add(item) {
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

  poll() {
    const a = this.items;
    if (a.length === 0) return null;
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

function cmpNum(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Sweep line from left to right over the x coordinates where something can change (every building's left and
 * right edge), keeping a max-heap of the buildings that have started. At each x:
 *  1. add every building starting at or before x;
 *  2. discard buildings from the top of the heap that have already ended (right <= x). Buildings buried below
 *     the top are removed lazily, only when they surface;
 *  3. the visible height is the top of the heap, or 0 if it is empty.
 * Emit [x, height] whenever the height differs from the previous one, so equal heights next to each other
 * (even from different buildings) do not produce a spurious point. The skyline starts at ground level and
 * always ends with a point at height 0.
 *
 * Buildings are [left, right, height] triples spanning [left, right) with left < right and height > 0
 * (otherwise RangeError, the analogue of IllegalArgumentException; a NaN is rejected too); coordinates and
 * heights are Numbers, so integer and floating-point inputs both work. The input is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function getSkyline(buildings) {
  for (const b of buildings) {
    if (!(b[0] < b[1]) || !(b[2] > 0)) {
      throw new RangeError("invalid building " + show(b));
    }
  }

  const ordered = buildings.slice();
  ordered.sort((a, b) => cmpNum(a[0], b[0]) || cmpNum(a[1], b[1]) || cmpNum(a[2], b[2]));
  const xSet = new Set();
  for (const b of ordered) {
    xSet.add(b[0] + 0); // + 0 turns -0 into 0 so both zeros are one coordinate
    xSet.add(b[1] + 0);
  }
  const xs = Array.from(xSet).sort(cmpNum);

  const skyline = [];
  // Tallest first; among equal heights the one ending first.
  const heap = new Heap((a, b) => cmpNum(b[2], a[2]) || cmpNum(a[1], b[1]));
  let index = 0;
  let previous = 0;
  for (const x of xs) {
    while (index < ordered.length && ordered[index][0] <= x) {
      heap.add(ordered[index]);
      index++;
    }
    while (!heap.isEmpty() && heap.peek()[1] <= x) {
      heap.poll();
    }
    const current = heap.isEmpty() ? 0 : heap.peek()[2];
    if (current !== previous) {
      skyline.push([x, current]);
      previous = current;
    }
  }
  return skyline;
}

/**
 * Independent oracle for integer coordinates: compute the visible height of every unit column directly, then
 * list the columns where it changes.
 */
function getSkylineByColumns(buildings) {
  const skyline = [];
  if (buildings.length === 0) {
    return skyline;
  }
  let low = Infinity;
  let high = -Infinity;
  for (const b of buildings) {
    low = Math.min(low, Math.trunc(b[0]));
    high = Math.max(high, Math.trunc(b[1]));
  }
  let previous = 0;
  for (let x = low; x <= high; x++) {
    let current = 0;
    for (const b of buildings) {
      if (b[0] <= x && x < b[1]) {
        current = Math.max(current, b[2]);
      }
    }
    if (current !== previous) {
      skyline.push([x, current]);
      previous = current;
    }
  }
  return skyline;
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

function same(actual, expected) {
  return deepEquals(actual, expected);
}

function showPoints(points) {
  return "[" + points.map((p) => `${p[0]} -> ${p[1]}`).join(", ") + "]";
}

function b(...values) {
  const result = [];
  for (let i = 0; i < Math.trunc(values.length / 3); i++) {
    result.push([values[3 * i], values[3 * i + 1], values[3 * i + 2]]);
  }
  return result;
}

function p(...values) {
  const result = [];
  for (let i = 0; i < Math.trunc(values.length / 2); i++) {
    result.push([values[2 * i], values[2 * i + 1]]);
  }
  return result;
}

function runTests() {
  const promptBuildings = b(0, 15, 3, 4, 11, 5, 19, 23, 4);
  const promptExpected = p(0, 3, 4, 5, 11, 3, 15, 0, 19, 4, 23, 0);
  let result = getSkyline(promptBuildings);
  check(1, same(result, promptExpected), `prompt example | Expected: ${showPoints(promptExpected)}, Got: ${showPoints(result)}`);

  const testCases = [
    ["no buildings", b(), p()],
    ["one building", b(2, 9, 6), p(2, 6, 9, 0)],
    ["touching buildings of equal height merge", b(0, 3, 5, 3, 6, 5), p(0, 5, 6, 0)],
    ["touching buildings of different height", b(0, 3, 5, 3, 6, 2), p(0, 5, 3, 2, 6, 0)],
    ["same start, different heights", b(0, 4, 2, 0, 4, 7), p(0, 7, 4, 0)],
    ["a tall building hides a short one entirely", b(0, 10, 9, 2, 5, 3), p(0, 9, 10, 0)],
    ["overlapping with the shorter one ending later", b(0, 6, 4, 2, 9, 2), p(0, 4, 6, 2, 9, 0)],
    ["tall building ends exactly where a short one starts", b(0, 5, 8, 5, 9, 1), p(0, 8, 5, 1, 9, 0)],
    ["gap between buildings", b(0, 2, 3, 5, 7, 3), p(0, 3, 2, 0, 5, 3, 7, 0)],
    ["a short building outlasts a tall one inside it", b(0, 8, 2, 3, 5, 6), p(0, 2, 3, 6, 5, 2, 8, 0)],
    ["floating-point coordinates", b(0.5, 2.5, 1, 1.5, 3.5, 2), p(0.5, 1, 1.5, 2, 3.5, 0)],
    ["unsorted input", b(19, 23, 4, 4, 11, 5, 0, 15, 3), promptExpected],
  ];
  let number = 1;
  for (const testCase of testCases) {
    number++;
    result = getSkyline(testCase[1]);
    check(number, same(result, testCase[2]), `${testCase[0]} | Expected: ${showPoints(testCase[2])}, Got: ${showPoints(result)}`);
  }

  number++;
  const errors = [];
  const invalid = [[3, 3, 5], [4, 2, 5], [0, 5, 0], [0, 5, -1], [0, 5, NaN], [NaN, 5, 1]];
  for (const badBuilding of invalid) {
    if (!throwsError(() => getSkyline([badBuilding]), RangeError)) {
      errors.push(show(badBuilding));
    }
  }
  check(
    number,
    errors.length === 0,
    `empty or inverted spans and non-positive (or NaN) heights raise RangeError | Accepted: ${show(errors)}`
  );

  number++;
  const original = b(0, 15, 3, 4, 11, 5);
  const snapshot = [original[0].slice(), original[1].slice()];
  getSkyline(original);
  check(number, deepEquals(original, snapshot), "the input array is not modified");

  number++;
  const rng = new Random(108);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const data = Array.from({ length: rng.nextInt(9) }, () => null);
    for (let i = 0; i < data.length; i++) {
      const left = rng.nextInt(13);
      data[i] = [left, left + 1 + rng.nextInt(8), 1 + rng.nextInt(6)];
    }
    const fast = getSkyline(data);
    const slow = getSkylineByColumns(data);
    if (!deepEquals(fast, slow)) {
      bad++;
    }
  }
  check(number, bad === 0, `1000 seeded random city blocks match the column-by-column oracle | Mismatches: ${bad}`);

  number++;
  const big = [];
  for (let i = 0; i < 20000; i++) {
    big.push([i, i + 5, ((i * 7919) % 100) + 1]);
  }
  result = getSkyline(big);
  let ok = result[result.length - 1][1] === 0;
  for (let i = 0; i + 1 < result.length; i++) {
    ok = ok && result[i][1] !== result[i + 1][1] && result[i][0] < result[i + 1][0];
  }
  check(
    number,
    ok,
    "20000 overlapping buildings: x strictly increasing, consecutive heights differ, ends at ground level"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
