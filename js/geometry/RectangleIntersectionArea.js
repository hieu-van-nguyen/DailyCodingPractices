/*
 * This problem was asked by Google.
 *
 * Given two rectangles on a 2D graph, return the area of their
 * intersection. If the rectangles don't intersect, return 0.
 *
 * For example, given the following rectangles:
 *
 * {
 *     "top_left": (1, 4),
 *     "dimensions": (3, 3) # width, height
 * }
 *
 * and
 *
 * {
 *     "top_left": (0, 5),
 *     "dimensions": (4, 3) # width, height
 * }
 *
 * return 6.
 *
 * (In JavaScript a rectangle is new Rect(x, y, width, height), where (x, y) is the top_left corner.)
 */

"use strict";

/** A rectangle given by its top-left corner (x, y) and its dimensions; y grows upward. */
class Rect {
  constructor(x, y, width, height) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }
}

/** [left, bottom, right, top]; y grows upward, so height extends *down* from the top-left corner. */
function bounds(rect) {
  if (Number.isNaN(rect.width) || Number.isNaN(rect.height) || Number.isNaN(rect.x) || Number.isNaN(rect.y)) {
    throw new RangeError("rectangle values must not be NaN");
  }
  if (rect.width < 0 || rect.height < 0) {
    throw new RangeError("dimensions must be non-negative");
  }
  return [rect.x, rect.y - rect.height, rect.x + rect.width, rect.y];
}

/**
 * Two axis-aligned rectangles intersect in another axis-aligned rectangle (or nothing). Along each axis the
 * overlap is min(right edges) - max(left edges); if either overlap is zero or negative, the rectangles are
 * disjoint or only touch along an edge or corner, and the area is 0. Otherwise the area is width * height of
 * the overlap.
 *
 * Rectangles are given with y increasing upward, as in the prompt's example. Negative dimensions (or NaN
 * values) raise RangeError (IllegalArgumentException in Java).
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function intersectionArea(a, b) {
  const boxA = bounds(a);
  const boxB = bounds(b);

  const overlapWidth = Math.min(boxA[2], boxB[2]) - Math.max(boxA[0], boxB[0]);
  const overlapHeight = Math.min(boxA[3], boxB[3]) - Math.max(boxA[1], boxB[1]);
  if (overlapWidth <= 0 || overlapHeight <= 0) {
    return 0;
  }
  return overlapWidth * overlapHeight;
}

/** Independent oracle for integer rectangles: count the unit cells covered by both. */
function intersectionAreaByCells(a, b) {
  const cellsA = cells(a);
  const cellsB = cells(b);
  let count = 0;
  for (const cell of cellsA) {
    if (cellsB.has(cell)) {
      count++;
    }
  }
  return count;
}

function cells(rect) {
  const box = bounds(rect);
  if (!box.every((v) => Number.isInteger(v))) {
    throw new RangeError("the cell oracle needs integer rectangles");
  }
  const result = new Set();
  for (let x = box[0]; x < box[2]; x++) {
    for (let y = box[1]; y < box[3]; y++) {
      result.add(`${x},${y}`);
    }
  }
  return result;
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

// Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced.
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

function rect(x, y, w, h) {
  return new Rect(x, y, w, h);
}

function runTests() {
  const a = rect(1, 4, 3, 3);
  const b = rect(0, 5, 4, 3);
  let result = intersectionArea(a, b);
  check(1, result === 6, `prompt example | Expected: 6, Got: ${result}`);
  check(2, intersectionArea(b, a) === 6, "argument order does not matter");

  result = intersectionArea(rect(0, 2, 2, 2), rect(5, 9, 1, 1));
  check(3, result === 0, `far apart | Expected: 0, Got: ${result}`);

  result = intersectionArea(rect(0, 2, 2, 2), rect(2, 2, 2, 2));
  check(4, result === 0, `sharing only an edge | Expected: 0, Got: ${result}`);

  result = intersectionArea(rect(0, 2, 2, 2), rect(2, 4, 2, 2));
  check(5, result === 0, `touching at a corner | Expected: 0, Got: ${result}`);

  result = intersectionArea(rect(0, 10, 10, 10), rect(2, 8, 3, 2));
  check(6, result === 6, `one fully inside the other: area of the inner one | Expected: 6, Got: ${result}`);

  result = intersectionArea(rect(3, 3, 4, 2), rect(3, 3, 4, 2));
  check(7, result === 8, `identical rectangles | Expected: 8, Got: ${result}`);

  result = intersectionArea(rect(0, 1.5, 2.5, 1.5), rect(1, 2, 3, 1));
  check(8, Math.abs(result - 0.75) < 1e-9, `non-integer sizes | Expected: 0.75, Got: ${result}`);

  check(9, throwsError(() => intersectionArea(rect(0, 0, -1, 2), a), RangeError),
    "negative width raises RangeError (IllegalArgumentException in Java)");

  const rng = new SeededRandom(3);
  let mismatches = 0;
  for (let round = 0; round < 500; round++) {
    const r1 = rect(rng.nextInt(9) - 4, rng.nextInt(9) - 4, rng.nextInt(6), rng.nextInt(6));
    const r2 = rect(rng.nextInt(9) - 4, rng.nextInt(9) - 4, rng.nextInt(6), rng.nextInt(6));
    if (intersectionArea(r1, r2) !== intersectionAreaByCells(r1, r2)) {
      mismatches++;
    }
  }
  check(10, mismatches === 0, `500 seeded random integer pairs match the unit-cell count | Mismatches: ${mismatches}`);

  check(11, throwsError(() => intersectionArea(rect(0, 0, NaN, 2), a), RangeError),
    "a NaN dimension raises RangeError (IllegalArgumentException in Java)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
