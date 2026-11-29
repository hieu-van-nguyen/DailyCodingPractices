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
 * (In TypeScript a rectangle is new Rect(x, y, width, height), where (x, y) is the top_left corner.)
 */

export {};

/** A rectangle given by its top-left corner (x, y) and its dimensions; y grows upward. */
class Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;

  constructor(x: number, y: number, width: number, height: number) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }
}

/** [left, bottom, right, top]; y grows upward, so height extends *down* from the top-left corner. */
function bounds(rect: Rect): number[] {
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
function intersectionArea(a: Rect, b: Rect): number {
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
function intersectionAreaByCells(a: Rect, b: Rect): number {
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

function cells(rect: Rect): Set<string> {
  const box = bounds(rect);
  if (!box.every((v) => Number.isInteger(v))) {
    throw new RangeError("the cell oracle needs integer rectangles");
  }
  const result = new Set<string>();
  for (let x = box[0]; x < box[2]; x++) {
    for (let y = box[1]; y < box[3]; y++) {
      result.add(`${x},${y}`);
    }
  }
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function throwsRangeError(fn: () => void): boolean {
  try {
    fn();
    return false;
  } catch (e: unknown) {
    return e instanceof RangeError;
  }
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rand: () => number, bound: number): number {
  return Math.floor(rand() * bound);
}

/** Java prints doubles like 6.0; mirror that in descriptions. */
function dbl(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

function rect(x: number, y: number, w: number, h: number): Rect {
  return new Rect(x, y, w, h);
}

function main(): void {
  const a = rect(1, 4, 3, 3);
  const b = rect(0, 5, 4, 3);
  let result = intersectionArea(a, b);
  check(1, result === 6, `prompt example | Expected: 6, Got: ${dbl(result)}`);
  check(2, intersectionArea(b, a) === 6, "argument order does not matter");

  result = intersectionArea(rect(0, 2, 2, 2), rect(5, 9, 1, 1));
  check(3, result === 0, `far apart | Expected: 0, Got: ${dbl(result)}`);

  result = intersectionArea(rect(0, 2, 2, 2), rect(2, 2, 2, 2));
  check(4, result === 0, `sharing only an edge | Expected: 0, Got: ${dbl(result)}`);

  result = intersectionArea(rect(0, 2, 2, 2), rect(2, 4, 2, 2));
  check(5, result === 0, `touching at a corner | Expected: 0, Got: ${dbl(result)}`);

  result = intersectionArea(rect(0, 10, 10, 10), rect(2, 8, 3, 2));
  check(6, result === 6, `one fully inside the other: area of the inner one | Expected: 6, Got: ${dbl(result)}`);

  result = intersectionArea(rect(3, 3, 4, 2), rect(3, 3, 4, 2));
  check(7, result === 8, `identical rectangles | Expected: 8, Got: ${dbl(result)}`);

  result = intersectionArea(rect(0, 1.5, 2.5, 1.5), rect(1, 2, 3, 1));
  check(8, Math.abs(result - 0.75) < 1e-9, `non-integer sizes | Expected: 0.75, Got: ${dbl(result)}`);

  check(9, throwsRangeError(() => intersectionArea(rect(0, 0, -1, 2), a)),
    "negative width raises RangeError (IllegalArgumentException in Java)");

  const rng = mulberry32(3);
  let mismatches = 0;
  for (let round = 0; round < 500; round++) {
    const r1 = rect(nextInt(rng, 9) - 4, nextInt(rng, 9) - 4, nextInt(rng, 6), nextInt(rng, 6));
    const r2 = rect(nextInt(rng, 9) - 4, nextInt(rng, 9) - 4, nextInt(rng, 6), nextInt(rng, 6));
    if (intersectionArea(r1, r2) !== intersectionAreaByCells(r1, r2)) {
      mismatches++;
    }
  }
  check(10, mismatches === 0, `500 seeded random integer pairs match the unit-cell count | Mismatches: ${mismatches}`);

  check(11, throwsRangeError(() => intersectionArea(rect(0, 0, NaN, 2), a)),
    "a NaN dimension raises RangeError (IllegalArgumentException in Java)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
