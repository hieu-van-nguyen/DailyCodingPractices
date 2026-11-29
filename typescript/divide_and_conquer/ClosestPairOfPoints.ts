/*
 * This problem was asked by Google.
 *
 * Given a set of points (x, y) on a 2D cartesian plane, find the two closest
 * points. For example, given the points [(1, 1), (-1, -1), (3, 4), (6, 1),
 * (-1, -6), (-4, -3)], return [(-1, -1), (1, 1)]
 */

export {};

/**
 * A point with integer coordinates; natural order is by x, then by y (like Python tuples).
 * Coordinates are numbers (Java long): every coordinate used stays far below 2^53. Squared distances can exceed
 * 2^53, so they are computed and compared as bigint (see squared()).
 */
class Point {
  readonly x: number;
  readonly y: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  compareTo(other: Point): number {
    return this.x !== other.x ? (this.x < other.x ? -1 : 1) : this.y < other.y ? -1 : this.y > other.y ? 1 : 0;
  }

  equals(other: Point): boolean {
    return this.x === other.x && this.y === other.y;
  }

  toString(): string {
    return "(" + this.x + ", " + this.y + ")";
  }
}

const LONG_MAX = 2n ** 63n - 1n;
const LONG_MIN = -(2n ** 63n);

/** Java's Math.*Exact for long: throws when the exact result does not fit in 64 bits. */
function exact(value: bigint): bigint {
  if (value > LONG_MAX || value < LONG_MIN) {
    throw new RangeError("long overflow");
  }
  return value;
}

/** Squared distance, computed with exact arithmetic (overflow throws RangeError). */
function squared(p: Point, q: Point): bigint {
  const dx = exact(BigInt(p.x) - BigInt(q.x));
  const dy = exact(BigInt(p.y) - BigInt(q.y));
  return exact(exact(dx * dx) + exact(dy * dy));
}

/** Square of a coordinate difference as an exact 64-bit bigint. */
function square(d: number): bigint {
  const b = BigInt(d);
  return exact(b * b);
}

/** Result of solving a range: best squared distance, the pair, and the range's points sorted by y. */
interface Solution {
  readonly best: bigint;
  readonly p: Point;
  readonly q: Point;
  readonly byY: Point[];
}

function byYThenX(a: Point, b: Point): number {
  return a.y !== b.y ? (a.y < b.y ? -1 : 1) : a.x < b.x ? -1 : a.x > b.x ? 1 : 0;
}

function byNaturalOrder(a: Point, b: Point): number {
  return a.compareTo(b);
}

/**
 * Divide and conquer. Sort by x, split into a left and right half, and find the closest pair inside each half
 * recursively. The best pair could still straddle the dividing line, but only points within delta (the best
 * distance so far) of the line can take part, and when those are listed by y, each only needs comparing with
 * the next few (at most 7) points above it, since that many points fit in a delta x 2*delta box with all
 * pairwise distances at least delta. So the merge step is linear and the whole algorithm O(n log n), against
 * O(n^2) for trying every pair.
 *
 * Distances are compared squared, so integer coordinates stay exact (computed with exact 64-bit bigint arithmetic:
 * coordinates within +-1.5e9 are always safe). Returns the pair as an array [p, q] with p <= q (the prompt's
 * example gives [(-1, -1), (1, 1)]); when several pairs tie, one of them is returned. Duplicate points are
 * distance 0 apart and are returned if present. At least two points are needed
 * (Error otherwise, Java's IllegalArgumentException). The input list is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function closestPair(points: readonly Point[]): [Point, Point] {
  if (points.length < 2) {
    throw new Error("need at least two points");
  }
  const byX = [...points].sort(byNaturalOrder);
  const result = solve(byX, 0, byX.length);
  const pair: [Point, Point] = [result.p, result.q];
  pair.sort(byNaturalOrder);
  return pair;
}

function solve(byX: Point[], lo: number, hi: number): Solution {
  if (hi - lo <= 3) {
    const chunk = byX.slice(lo, hi);
    let best = LONG_MAX;
    let bp: Point | null = null;
    let bq: Point | null = null;
    for (let i = 0; i < chunk.length; i++) {
      for (let j = i + 1; j < chunk.length; j++) {
        const d = squared(chunk[i] as Point, chunk[j] as Point);
        if (bp === null || d < best) {
          best = d;
          bp = chunk[i] as Point;
          bq = chunk[j] as Point;
        }
      }
    }
    chunk.sort(byYThenX);
    return { best, p: bp as Point, q: bq as Point, byY: chunk };
  }
  const mid = (lo + hi) >>> 1;
  const line = (byX[mid] as Point).x;
  const left = solve(byX, lo, mid);
  const right = solve(byX, mid, hi);
  let best: bigint;
  let p: Point;
  let q: Point;
  if (left.best <= right.best) {
    best = left.best;
    p = left.p;
    q = left.q;
  } else {
    best = right.best;
    p = right.p;
    q = right.q;
  }
  const yLeft = left.byY;
  const yRight = right.byY;
  const merged: Point[] = []; // merge the two halves by y
  let i = 0;
  let j = 0;
  while (i < yLeft.length && j < yRight.length) {
    if (byYThenX(yLeft[i] as Point, yRight[j] as Point) <= 0) {
      merged.push(yLeft[i++] as Point);
    } else {
      merged.push(yRight[j++] as Point);
    }
  }
  while (i < yLeft.length) {
    merged.push(yLeft[i++] as Point);
  }
  while (j < yRight.length) {
    merged.push(yRight[j++] as Point);
  }

  const strip: Point[] = [];
  for (const point of merged) {
    if (square(point.x - line) < best) {
      strip.push(point);
    }
  }
  for (let a = 0; a < strip.length; a++) {
    for (let b = a + 1; b < strip.length; b++) {
      const dy = (strip[b] as Point).y - (strip[a] as Point).y;
      if (square(dy) >= best) {
        break;
      }
      const d = squared(strip[a] as Point, strip[b] as Point);
      if (d < best) {
        best = d;
        p = strip[a] as Point;
        q = strip[b] as Point;
      }
    }
  }
  return { best, p, q, byY: merged };
}

/** Independent oracle: the smallest squared distance over every pair. */
function closestDistanceByBruteForce(points: readonly Point[]): bigint {
  let best = LONG_MAX;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const d = squared(points[i] as Point, points[j] as Point);
      if (d < best) {
        best = d;
      }
    }
  }
  return best;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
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

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function pts(...coordinates: number[]): Point[] {
  const list: Point[] = [];
  for (let i = 0; i < coordinates.length; i += 2) {
    list.push(new Point(coordinates[i] as number, coordinates[i + 1] as number));
  }
  return list;
}

function count(list: readonly Point[], p: Point): number {
  return list.filter((x) => x.equals(p)).length;
}

function pairEquals(actual: readonly Point[], expected: readonly Point[]): boolean {
  return actual.length === expected.length && actual.every((p, i) => p.equals(expected[i] as Point));
}

/** Java Arrays.toString style. */
function fmt(items: readonly Point[]): string {
  return "[" + items.map(String).join(", ") + "]";
}

function main(): void {
  const points = pts(1, 1, -1, -1, 3, 4, 6, 1, -1, -6, -4, -3);
  let result = closestPair(points);
  check(
    1,
    pairEquals(result, [new Point(-1, -1), new Point(1, 1)]),
    `prompt example | Expected: [(-1, -1), (1, 1)], Got: ${fmt(result)}`,
  );

  check(2, pairEquals(closestPair(pts(0, 0, 3, 4)), [new Point(0, 0), new Point(3, 4)]), "exactly two points");
  check(
    3,
    pairEquals(closestPair(pts(2, 2, 9, 9, 2, 2, 0, 5)), [new Point(2, 2), new Point(2, 2)]),
    "duplicate points are at distance 0",
  );

  result = closestPair(pts(0, 0, 10, 0, 5, 1, 5, -1, 20, 20));
  check(
    4,
    pairEquals(result, [new Point(5, -1), new Point(5, 1)]),
    `a close pair that straddles the middle | Got: ${fmt(result)}`,
  );

  let errors = 0;
  for (const bad of [pts(), pts(1, 1)]) {
    try {
      closestPair(bad);
      errors++;
    } catch (e: unknown) {
      // expected
      if (!(e instanceof Error)) {
        errors++;
      }
    }
  }
  check(5, errors === 0, "fewer than two points raises IllegalArgumentException");

  const original = [...points];
  closestPair(points);
  closestPair(Object.freeze([...points])); // frozen array = unmodifiable list
  check(6, pairEquals(points, original), "the input list is not reordered (an unmodifiable list works too)");

  const rng = mulberry32(147);
  let bad = 0;
  const spans = [3, 10, 1000];
  for (let round = 0; round < 1500; round++) {
    const span = spans[nextInt(rng, spans.length)] as number;
    const list: Point[] = [];
    const size = 2 + nextInt(rng, 39);
    for (let i = 0; i < size; i++) {
      list.push(new Point(nextInt(rng, 2 * span + 1) - span, nextInt(rng, 2 * span + 1) - span));
    }
    const pair = closestPair(list);
    const p = pair[0];
    const q = pair[1];
    if (
      squared(p, q) !== closestDistanceByBruteForce(list) ||
      count(list, p) < 1 ||
      count(list, q) < 1 ||
      (p.equals(q) && count(list, p) < 2)
    ) {
      bad++;
    }
  }
  check(
    7,
    bad === 0,
    "1500 seeded random point sets: the pair returned is at the true minimum distance and " +
      `really comes from the input (dense and sparse sets) | Bad: ${bad}`,
  );

  const n = 50_000;
  const big: Point[] = [];
  for (let i = 0; i < n; i++) {
    big.push(new Point(nextInt(rng, 2_000_000_001) - 1_000_000_000, nextInt(rng, 2_000_000_001) - 1_000_000_000));
  }
  let pair = closestPair(big);
  const sample = [...big].sort(byNaturalOrder);
  let neighbourBest = LONG_MAX;
  for (let i = 0; i + 1 < sample.length; i++) {
    const d = squared(sample[i] as Point, sample[i + 1] as Point);
    if (d < neighbourBest) {
      neighbourBest = d;
    }
  }
  check(
    8,
    squared(pair[0], pair[1]) <= neighbourBest,
    "50000 points in O(n log n): never worse than the best of the x-sorted neighbours",
  );

  const line: Point[] = [];
  for (let i = 0; i < 30_000; i++) {
    line.push(new Point((i * 7919) % 100_003, 5)); // i * 7919 < 2.4e8: exact in a number
  }
  pair = closestPair(line);
  const xs = line.map((pt) => pt.x).sort((a, b) => a - b);
  let smallestGap = Number.MAX_SAFE_INTEGER; // on a line the closest pair is adjacent in order
  for (let i = 0; i + 1 < xs.length; i++) {
    smallestGap = Math.min(smallestGap, (xs[i + 1] as number) - (xs[i] as number));
  }
  check(
    9,
    Math.abs(pair[0].x - pair[1].x) === smallestGap,
    `30000 collinear points (every strip point shares a y): the smallest gap ${smallestGap} is found`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
