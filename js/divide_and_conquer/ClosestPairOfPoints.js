/*
 * This problem was asked by Google.
 *
 * Given a set of points (x, y) on a 2D cartesian plane, find the two closest
 * points. For example, given the points [(1, 1), (-1, -1), (3, 4), (6, 1),
 * (-1, -6), (-4, -3)], return [(-1, -1), (1, 1)]
 */

"use strict";

// Java used long squared distances (up to ~8e18, beyond 2^53), so squared distances are BigInt here;
// coordinates themselves stay Numbers (all test coordinates are within +-1e9).
const LONG_MIN = -(2n ** 63n);
const LONG_MAX = 2n ** 63n - 1n;

/** Throws RangeError when a BigInt result would not fit in a Java long (Math.*Exact behaviour). */
function exact(v) {
  if (v < LONG_MIN || v > LONG_MAX) throw new RangeError("long overflow");
  return v;
}

/** A point with integer coordinates; natural order is by x, then by y (like Python tuples). */
class Point {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }

  compareTo(other) {
    if (this.x !== other.x) return this.x < other.x ? -1 : 1;
    if (this.y !== other.y) return this.y < other.y ? -1 : 1;
    return 0;
  }

  equals(other) {
    return this.x === other.x && this.y === other.y;
  }

  toString() {
    return "(" + this.x + ", " + this.y + ")";
  }
}

const comparePoints = (a, b) => a.compareTo(b);

/** Squared distance, computed with exact arithmetic (overflow throws RangeError). Returns a BigInt. */
function squared(p, q) {
  const dx = exact(BigInt(p.x) - BigInt(q.x));
  const dy = exact(BigInt(p.y) - BigInt(q.y));
  return exact(exact(exact(dx * dx) + exact(dy * dy)));
}

/** Square of a Number difference as BigInt (exact, with long overflow check). */
function squareOf(d) {
  const b = BigInt(d);
  return exact(b * b);
}

const BY_Y_THEN_X = (a, b) => {
  if (a.y !== b.y) return a.y < b.y ? -1 : 1;
  if (a.x !== b.x) return a.x < b.x ? -1 : 1;
  return 0;
};

/**
 * Divide and conquer. Sort by x, split into a left and right half, and find the closest pair inside each half
 * recursively. The best pair could still straddle the dividing line, but only points within delta (the best
 * distance so far) of the line can take part, and when those are listed by y, each only needs comparing with
 * the next few (at most 7) points above it, since that many points fit in a delta x 2*delta box with all
 * pairwise distances at least delta. So the merge step is linear and the whole algorithm O(n log n), against
 * O(n^2) for trying every pair.
 *
 * Distances are compared squared (as BigInt), so integer coordinates stay exact. Returns the pair as an array
 * [p, q] with p <= q (the prompt's example gives [(-1, -1), (1, 1)]); when several pairs tie, one of them is
 * returned. Duplicate points are distance 0 apart and are returned if present. At least two points are needed
 * (RangeError otherwise). The input list is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function closestPair(points) {
  if (points.length < 2) {
    throw new RangeError("need at least two points");
  }
  const byX = [...points].sort(comparePoints);
  const result = solve(byX, 0, byX.length);
  const pair = [result.p, result.q];
  pair.sort(comparePoints);
  return pair;
}

function solve(byX, lo, hi) {
  if (hi - lo <= 3) {
    const chunk = byX.slice(lo, hi);
    let best = LONG_MAX;
    let bp = null;
    let bq = null;
    for (let i = 0; i < chunk.length; i++) {
      for (let j = i + 1; j < chunk.length; j++) {
        const d = squared(chunk[i], chunk[j]);
        if (bp === null || d < best) {
          best = d;
          bp = chunk[i];
          bq = chunk[j];
        }
      }
    }
    chunk.sort(BY_Y_THEN_X);
    return { best, p: bp, q: bq, byY: chunk };
  }
  const mid = (lo + hi) >>> 1;
  const line = byX[mid].x;
  const left = solve(byX, lo, mid);
  const right = solve(byX, mid, hi);
  let best;
  let p;
  let q;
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
  const merged = []; // merge the two halves by y
  let i = 0;
  let j = 0;
  while (i < yLeft.length && j < yRight.length) {
    if (BY_Y_THEN_X(yLeft[i], yRight[j]) <= 0) {
      merged.push(yLeft[i++]);
    } else {
      merged.push(yRight[j++]);
    }
  }
  while (i < yLeft.length) merged.push(yLeft[i++]);
  while (j < yRight.length) merged.push(yRight[j++]);

  const strip = [];
  for (const point of merged) {
    const dx = point.x - line;
    if (squareOf(dx) < best) {
      strip.push(point);
    }
  }
  for (let a = 0; a < strip.length; a++) {
    for (let b = a + 1; b < strip.length; b++) {
      const dy = strip[b].y - strip[a].y;
      if (squareOf(dy) >= best) {
        break;
      }
      const d = squared(strip[a], strip[b]);
      if (d < best) {
        best = d;
        p = strip[a];
        q = strip[b];
      }
    }
  }
  return { best, p, q, byY: merged };
}

/** Independent oracle: the smallest squared distance (BigInt) over every pair. */
function closestDistanceByBruteForce(points) {
  let best = LONG_MAX;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const d = squared(points[i], points[j]);
      if (d < best) best = d;
    }
  }
  return best;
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

function pts(...coordinates) {
  const list = [];
  for (let i = 0; i < coordinates.length; i += 2) {
    list.push(new Point(coordinates[i], coordinates[i + 1]));
  }
  return list;
}

function pointsEqual(a, b) {
  return a.length === b.length && a.every((p, i) => p.equals(b[i]));
}

function count(list, p) {
  let c = 0;
  for (const q of list) if (q.equals(p)) c++;
  return c;
}

function runTests() {
  const points = pts(1, 1, -1, -1, 3, 4, 6, 1, -1, -6, -4, -3);
  let result = closestPair(points);
  check(1, pointsEqual(result, [new Point(-1, -1), new Point(1, 1)]),
    `prompt example | Expected: [(-1, -1), (1, 1)], Got: [${result.join(", ")}]`);

  check(2, pointsEqual(closestPair(pts(0, 0, 3, 4)), [new Point(0, 0), new Point(3, 4)]),
    "exactly two points");
  check(3, pointsEqual(closestPair(pts(2, 2, 9, 9, 2, 2, 0, 5)), [new Point(2, 2), new Point(2, 2)]),
    "duplicate points are at distance 0");

  result = closestPair(pts(0, 0, 10, 0, 5, 1, 5, -1, 20, 20));
  check(4, pointsEqual(result, [new Point(5, -1), new Point(5, 1)]),
    `a close pair that straddles the middle | Got: [${result.join(", ")}]`);

  let errors = 0;
  for (const bad of [pts(), pts(1, 1)]) {
    if (!throwsError(() => closestPair(bad), RangeError)) errors++;
  }
  check(5, errors === 0, "fewer than two points raises RangeError (Java: IllegalArgumentException)");

  const original = [...points];
  closestPair(points);
  closestPair(Object.freeze([...points]));
  check(6, pointsEqual(points, original), "the input list is not reordered (a frozen list works too)");

  const rng = new Random(147);
  let bad = 0;
  const spans = [3, 10, 1000];
  for (let round = 0; round < 1500; round++) {
    const span = spans[rng.nextInt(spans.length)];
    const list = [];
    const size = 2 + rng.nextInt(39);
    for (let i = 0; i < size; i++) {
      list.push(new Point(rng.nextInt(2 * span + 1) - span, rng.nextInt(2 * span + 1) - span));
    }
    const pair = closestPair(list);
    const p = pair[0];
    const q = pair[1];
    const dx = p.x - q.x;
    const dy = p.y - q.y;
    if (BigInt(dx * dx + dy * dy) !== closestDistanceByBruteForce(list) || count(list, p) < 1 || count(list, q) < 1
      || (p.equals(q) && count(list, p) < 2)) {
      bad++;
    }
  }
  check(7, bad === 0, "1500 seeded random point sets: the pair returned is at the true minimum distance and "
    + `really comes from the input (dense and sparse sets) | Bad: ${bad}`);

  const n = 50000;
  const big = [];
  for (let i = 0; i < n; i++) {
    big.push(new Point(rng.nextInt(2000000001) - 1000000000, rng.nextInt(2000000001) - 1000000000));
  }
  let pair = closestPair(big);
  const sample = [...big].sort(comparePoints);
  let neighbourBest = LONG_MAX;
  for (let i = 0; i + 1 < sample.length; i++) {
    const d = squared(sample[i], sample[i + 1]);
    if (d < neighbourBest) neighbourBest = d;
  }
  check(8, squared(pair[0], pair[1]) <= neighbourBest,
    "50000 points in O(n log n): never worse than the best of the x-sorted neighbours");

  const line = [];
  for (let i = 0; i < 30000; i++) {
    line.push(new Point((i * 7919) % 100003, 5));
  }
  pair = closestPair(line);
  const xs = line.map((p) => p.x).sort((a, b) => a - b);
  let smallestGap = Infinity; // on a line the closest pair is adjacent in order
  for (let i = 0; i + 1 < xs.length; i++) {
    smallestGap = Math.min(smallestGap, xs[i + 1] - xs[i]);
  }
  check(9, Math.abs(pair[0].x - pair[1].x) === smallestGap,
    `30000 collinear points (every strip point shares a y): the smallest gap ${smallestGap} is found`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
