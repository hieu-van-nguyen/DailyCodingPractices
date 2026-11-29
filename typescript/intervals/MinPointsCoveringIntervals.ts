/*
 * This problem was asked by Google.
 *
 * Given a set of closed intervals, find the smallest set of numbers that
 * covers all the intervals. If there are multiple smallest sets, return
 * any of them.
 *
 * For example, given the intervals [0, 3], [2, 6], [3, 4], [6, 9], one set
 * of numbers that covers all these intervals is {3, 6}
 *
 * This problem was asked by Microsoft.
 *
 * Let X be a set of n intervals on the real line. We say that a set of
 * points P "stabs" X if every interval in X contains at least one point in
 * P. Compute the smallest set of points that stabs X.
 *
 * For example, given the intervals [(1, 4), (4, 5), (7, 9), (9, 12)], you
 * should return [4, 9]
 *
 * (Same problem as above, so the same function solves it. Here the answer
 * is unique: (1, 4) and (4, 5) share only the point 4, and (7, 9) and
 * (9, 12) share only the point 9.)
 */

export {};

// Java long values here are tiny (< 2^53), so plain number is used.

/**
 * Greedy by right endpoint. Sort intervals by end; walk through them, and whenever an interval isn't already
 * covered by the last chosen point, choose that interval's end. The end is the furthest-right point
 * that still covers the current interval, so it covers as many of the following intervals as any choice
 * could. Intervals are closed, so an interval starting exactly at the last chosen point is covered.
 *
 * Each interval is a [start, end] pair. Returns a sorted array of points. The input is not modified. Any
 * smallest set is acceptable, and this one may differ from the prompt's {3, 6} while having the same size.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function minCoverPoints(intervals: number[][]): number[] {
  const sorted: number[][] = intervals.slice();
  sorted.sort((a, b) => a[1] - b[1]);
  const points: number[] = [];
  for (const interval of sorted) {
    if (points.length === 0 || interval[0] > points[points.length - 1]) {
      points.push(interval[1]);
    }
  }
  return points;
}

/** Independent validity check: does every interval contain some point? */
function covers(points: number[], intervals: number[][]): boolean {
  for (const interval of intervals) {
    let hit = false;
    for (const p of points) {
      if (interval[0] <= p && p <= interval[1]) {
        hit = true;
        break;
      }
    }
    if (!hit) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function deepCopy(intervals: number[][]): number[][] {
  return intervals.map((interval) => interval.slice());
}

/** Java Arrays.toString / Arrays.deepToString style formatting. */
function fmt(value: number[] | number[][]): string {
  return `[${(value as unknown[]).map((v) => (Array.isArray(v) ? fmt(v as number[]) : String(v))).join(", ")}]`;
}

function sameArray(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function sameDeep(a: number[][], b: number[][]): boolean {
  return a.length === b.length && a.every((v, i) => sameArray(v, b[i]));
}

/** Seeded PRNG (mulberry32) returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bitCount(x: number): number {
  let count = 0;
  let v = x >>> 0;
  while (v !== 0) {
    v &= v - 1;
    count++;
  }
  return count;
}

function main(): void {
  const names: string[] = ["prompt example", "disjoint intervals need one point each", "nested intervals",
    "single interval", "empty input", "all share a common point", "closed intervals touching at an endpoint"];
  const inputs: number[][][] = [
    [[0, 3], [2, 6], [3, 4], [6, 9]],
    [[1, 2], [3, 4], [5, 6]],
    [[1, 10], [2, 3], [4, 5]],
    [[4, 8]],
    [],
    [[1, 5], [2, 6], [3, 7]],
    [[1, 2], [2, 3]],
  ];
  const expectedSizes: number[] = [2, 3, 2, 1, 0, 1, 1];
  for (let i = 0; i < names.length; i++) {
    const snapshot = deepCopy(inputs[i]);
    const points = minCoverPoints(inputs[i]);
    const ok = points.length === expectedSizes[i] && covers(points, inputs[i]) && sameDeep(inputs[i], snapshot);
    check(i + 1, ok, `${names[i]} | Expected size: ${expectedSizes[i]}, Got: ${fmt(points)}`);
  }

  const stabbing: number[][] = [[1, 4], [4, 5], [7, 9], [9, 12]];
  const points = minCoverPoints(stabbing);
  check(names.length + 1, sameArray(points, [4, 9]) && covers(points, stabbing),
    `stabbing prompt example | Expected: [4, 9], Got: ${fmt(points)}`);

  // Exhaustive oracle: try every subset of the candidate points 0..12 and keep the smallest that covers.
  const rng = mulberry32(30);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  const bad: number[][][] = [];
  for (let round = 0; round < 300; round++) {
    const intervals: number[][] = [];
    const count = nextInt(7);
    for (let i = 0; i < count; i++) {
      const start = nextInt(9);
      intervals.push([start, start + nextInt(5)]);
    }
    let smallest = Number.MAX_SAFE_INTEGER;
    for (let mask = 0; mask < (1 << 13); mask++) {
      const size = bitCount(mask);
      if (size >= smallest) {
        continue;
      }
      const combo: number[] = [];
      for (let p = 0; p < 13; p++) {
        if (((mask >> p) & 1) !== 0) {
          combo.push(p);
        }
      }
      if (covers(combo, intervals)) {
        smallest = size;
      }
    }
    if (minCoverPoints(intervals).length !== smallest) {
      bad.push(intervals);
    }
  }
  check(names.length + 2, bad.length === 0, `300 seeded random sets: size equals the exhaustive minimum | Bad: ${
    bad.length === 0 ? "[]" : fmt(bad[0])}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
