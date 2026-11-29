/*
 * This problem was asked by Google.
 *
 * You are given given a list of rectangles represented by min and max x-
 * and y-coordinates. Compute whether or not a pair of rectangles overlap
 * each other. If one rectangle completely covers another, it is considered
 * overlapping.
 *
 * For example, given the following rectangles:
 *
 * {
 *     "top_left": (1, 4),
 *     "dimensions": (3, 3) # width, height
 * },
 * {
 *     "top_left": (-1, 3),
 *     "dimensions": (2, 1)
 * },
 * {
 *     "top_left": (0, 5),
 *     "dimensions": (4, 3)
 * }
 *
 * return true as the first and third rectangle overlap each other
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

/** True if the two [left, bottom, right, top] boxes share positive area. */
function overlap(a: number[], b: number[]): boolean {
  return Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0
    && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0;
}

/**
 * Every pair (i, j), i < j, of rectangles that overlap, as [i, j]. Checks all pairs directly.
 *
 * Overlap means a region of positive area in common, which includes one rectangle covering another.
 * Rectangles that merely touch along an edge or corner (such as the prompt's first and second rectangles,
 * which meet at x = 1) do not overlap, and rectangles with zero width or height can't overlap anything.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(k) for k overlapping pairs
 */
function overlappingPairs(rects: Rect[]): number[][] {
  const boxes = rects.map(bounds);
  const pairs: number[][] = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (overlap(boxes[i], boxes[j])) {
        pairs.push([i, j]);
      }
    }
  }
  return pairs;
}

interface Entry {
  box: number[];
  index: number;
}

/**
 * Returns indices [i, j], i < j, of some overlapping pair, or null.
 *
 * Sweep over x: process rectangles by increasing left edge and keep an `active` list of those whose
 * right edge is still beyond the current left edge. Anything else can't reach the current rectangle, so only
 * active rectangles need a y-range comparison, and the first hit ends the search. Worst case (everything
 * active, nothing overlapping in y) is still O(n^2), but typical inputs prune heavily.
 *
 * Time Complexity: O(n log n) to sort, plus O(n * active)
 * Space Complexity: O(n)
 */
function findOverlappingPair(rects: Rect[]): number[] | null {
  const boxes: Entry[] = [];
  for (let i = 0; i < rects.length; i++) {
    const box = bounds(rects[i]);
    if (box[2] > box[0] && box[3] > box[1]) { // skip zero-area
      boxes.push({ box, index: i });
    }
  }
  boxes.sort((p, q) => p.box[0] - q.box[0]);

  let active: Entry[] = [];
  for (const entry of boxes) {
    active = active.filter((e) => e.box[2] > entry.box[0]);
    for (const other of active) {
      if (overlap(entry.box, other.box)) {
        return [Math.min(entry.index, other.index), Math.max(entry.index, other.index)];
      }
    }
    active.push(entry);
  }
  return null;
}

function hasOverlap(rects: Rect[]): boolean {
  return findOverlappingPair(rects) !== null;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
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

function throwsRangeError(fn: () => void): boolean {
  try {
    fn();
  } catch (e: unknown) {
    return e instanceof RangeError;
  }
  return false;
}

function rect(x: number, y: number, w: number, h: number): Rect {
  return new Rect(x, y, w, h);
}

function arraysEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function show(pairs: number[][]): string {
  return "[" + pairs.map((p) => `(${p[0]}, ${p[1]})`).join(", ") + "]";
}

function cells(r: Rect): Set<string> {
  const box = bounds(r);
  const result = new Set<string>();
  for (let x = Math.trunc(box[0]); x < Math.trunc(box[2]); x++) {
    for (let y = Math.trunc(box[1]); y < Math.trunc(box[3]); y++) {
      result.add(`${x},${y}`);
    }
  }
  return result;
}

function cellsIntersect(r1: Rect, r2: Rect): boolean {
  const other = cells(r2);
  for (const cell of cells(r1)) {
    if (other.has(cell)) {
      return true;
    }
  }
  return false;
}

function main(): void {
  const prompt: Rect[] = [rect(1, 4, 3, 3), rect(-1, 3, 2, 1), rect(0, 5, 4, 3)];
  check(1, hasOverlap(prompt), "prompt example | Expected: true");

  // Hand-checked: rect 1 spans x[1,4] y[1,4]; rect 2 x[-1,1] y[2,3];
  // rect 3 x[0,4] y[2,5]. Rects 1 and 3 overlap, and so do 2 and 3
  // (x[0,1] by y[2,3]); 1 and 2 only touch along x = 1.
  const pairs = overlappingPairs(prompt);
  check(2, pairs.length === 2 && arraysEqual(pairs[0], [0, 2]) && arraysEqual(pairs[1], [1, 2]),
    "all overlapping pairs | Expected: [(0, 2), (1, 2)], Got: " + show(pairs));

  const pair = findOverlappingPair(prompt);
  check(3, pair !== null && (arraysEqual(pair, [0, 2]) || arraysEqual(pair, [1, 2])),
    "the sweep returns a genuinely overlapping pair | Got: " + (pair === null ? "null" : `[${pair.join(", ")}]`));

  check(4, !hasOverlap(prompt.slice(0, 2)), "rectangles that only touch do not overlap | Expected: false");
  check(5, hasOverlap([rect(0, 10, 10, 10), rect(2, 8, 3, 2)]), "one completely covers another | Expected: true");
  check(6, !hasOverlap([rect(0, 2, 2, 2), rect(5, 9, 1, 1)]), "far apart | Expected: false");
  check(7, !hasOverlap([]) && !hasOverlap([rect(0, 1, 1, 1)]), "fewer than two rectangles | Expected: false");
  check(8, !hasOverlap([rect(0, 5, 5, 5), rect(2, 3, 0, 2)]), "a zero-width rectangle has no area to overlap | Expected: false");

  // x ranges overlap but y ranges don't: the sweep must still check y.
  check(9, !hasOverlap([rect(0, 2, 5, 2), rect(1, 10, 5, 2)]), "x ranges overlap, y ranges do not | Expected: false");

  const rng = mulberry32(21);
  let mismatches = 0;
  for (let round = 0; round < 500; round++) {
    const rects: Rect[] = [];
    const count = nextInt(rng, 6);
    for (let i = 0; i < count; i++) {
      rects.push(rect(nextInt(rng, 7) - 3, nextInt(rng, 7) - 3, nextInt(rng, 5), nextInt(rng, 5)));
    }
    let expected = false;
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        expected = cellsIntersect(rects[i], rects[j]) || expected;
      }
    }
    const found = findOverlappingPair(rects);
    const validPair = found === null || (found[0] < found[1] && cellsIntersect(rects[found[0]], rects[found[1]]));
    if ((found !== null) !== expected || !validPair) {
      mismatches++;
    }
  }
  check(10, mismatches === 0, "500 seeded random sets match a unit-cell oracle, and any returned pair truly overlaps | Mismatches: " + mismatches);

  const threw = throwsRangeError(() => hasOverlap([rect(0, 0, -1, 1), rect(0, 0, 1, 1)]));
  check(11, threw, "negative dimensions raise RangeError (Java: IllegalArgumentException)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
