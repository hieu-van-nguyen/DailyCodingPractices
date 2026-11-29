/*
 * This problem was asked by Stripe.
 *
 * Given a collection of intervals, find the minimum number of intervals you
 * need to remove to make the rest of the intervals non-overlapping.
 *
 * Intervals can "touch", such as [0, 1] and [1, 2], but they won't be
 * considered overlapping.
 *
 * For example, given the intervals (7, 9), (2, 4), (5, 8), return 1 as the
 * last interval can be removed and the first two won't overlap.
 *
 * The intervals are not necessarily sorted in any order.
 */

export {};

// Java long values here are tiny (< 2^53), so plain number is used; Long.MIN_VALUE becomes -Infinity.

/**
 * Classic activity selection. Keeping the maximum number of mutually compatible intervals is the same as
 * removing the minimum, so sort by END time and greedily keep every interval that starts at or after the end
 * of the last one kept. Finishing earliest leaves the most room for what follows. An interval starting
 * exactly where the last one ended just touches it and is kept. Answer = total - kept.
 *
 * Each interval is a [start, end] pair. The input is not modified. Duplicates count as overlapping each
 * other.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n) for the sorted copy
 */
function minRemovals(intervals: number[][]): number {
  const sorted: number[][] = intervals.slice();
  sorted.sort((a, b) => a[1] - b[1]);
  let kept = 0;
  let lastEnd = -Infinity;
  for (const interval of sorted) {
    if (interval[0] >= lastEnd) {
      kept++;
      lastEnd = interval[1];
    }
  }
  return intervals.length - kept;
}

/** Independent oracle: find the largest subset (by bitmask) with no overlapping pair. */
function minRemovalsBruteForce(intervals: number[][]): number {
  const n = intervals.length;
  let bestKept = 0;
  for (let mask = 0; mask < (1 << n); mask++) {
    const chosen: number[][] = [];
    for (let i = 0; i < n; i++) {
      if (((mask >> i) & 1) !== 0) {
        chosen.push(intervals[i]);
      }
    }
    let disjoint = true;
    for (let i = 0; i < chosen.length && disjoint; i++) {
      for (let j = i + 1; j < chosen.length; j++) {
        const a = chosen[i];
        const b = chosen[j];
        if (!(a[1] <= b[0] || b[1] <= a[0])) {
          disjoint = false;
          break;
        }
      }
    }
    if (disjoint) {
      bestKept = Math.max(bestKept, chosen.length);
    }
  }
  return n - bestKept;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java Arrays.deepToString style formatting. */
function fmt(value: number[] | number[][]): string {
  return `[${(value as unknown[]).map((v) => (Array.isArray(v) ? fmt(v as number[]) : String(v))).join(", ")}]`;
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

function main(): void {
  const inputs: number[][][] = [
    [[7, 9], [2, 4], [5, 8]],
    [],
    [[1, 5]],
    [[0, 1], [1, 2], [2, 3]],              // touching intervals are fine
    [[1, 3], [1, 3], [1, 3]],              // identical intervals
    [[1, 10], [2, 3], [4, 5], [6, 7]],     // drop the long one, keep three
    [[1, 4], [2, 5], [3, 6]],
    [[1, 2], [2, 3], [3, 4], [1, 3]],
    [[5, 6], [1, 2], [3, 4]],              // unsorted but already disjoint
  ];
  const expecteds: number[] = [1, 0, 0, 0, 2, 1, 2, 1, 0];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const result = minRemovals(inputs[i]);
    check(testNumber, result === expecteds[i], `${fmt(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const original: number[][] = [[7, 9], [2, 4], [5, 8]];
  const snapshot: number[][] = [[7, 9], [2, 4], [5, 8]];
  minRemovals(original);
  check(testNumber, JSON.stringify(original) === JSON.stringify(snapshot), "input is not modified");

  testNumber++;
  const rng = mulberry32(10);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  const bad: number[][][] = [];
  for (let round = 0; round < 400; round++) {
    const intervals: number[][] = [];
    const count = nextInt(9);
    for (let i = 0; i < count; i++) {
      const start = nextInt(9);
      intervals.push([start, start + nextInt(4) + 1]);
    }
    if (minRemovals(intervals) !== minRemovalsBruteForce(intervals)) {
      bad.push(intervals);
    }
  }
  check(testNumber, bad.length === 0, `400 seeded random sets match the subset oracle | Bad: ${
    bad.length === 0 ? "[]" : fmt(bad[0])}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
