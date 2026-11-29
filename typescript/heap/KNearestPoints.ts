/*
 * This problem was asked by LinkedIn.
 *
 * Given a list of points, a central point, and an integer k, find the
 * nearest k points from the central point.
 *
 * For example, given the list of points [(0, 0), (5, 4), (3, 1)], the
 * central point (1, 2), and k = 2, return [(0, 0), (3, 1)].
 */

export {};

/** Minimal binary heap ordered by a comparator (smallest per comparator on top), like java.util.PriorityQueue. */
class PriorityQueue<T> {
  private readonly items: T[] = [];
  private readonly compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare;
  }

  get size(): number {
    return this.items.length;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  add(item: T): void {
    const items = this.items;
    let i = items.length;
    items.push(item);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) {
        break;
      }
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll(): T | undefined {
    const items = this.items;
    if (items.length === 0) {
      return undefined;
    }
    const top = items[0];
    const last = items.pop() as T;
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let best = i;
        if (l < items.length && this.compare(items[l], items[best]) < 0) {
          best = l;
        }
        if (r < items.length && this.compare(items[r], items[best]) < 0) {
          best = r;
        }
        if (best === i) {
          break;
        }
        [items[i], items[best]] = [items[best], items[i]];
        i = best;
      }
    }
    return top;
  }
}

interface Keyed {
  distance: bigint; // exact 64-bit squared distance (can exceed 2^53 for int32 coordinates)
  index: number;
  point: number[];
}

const LONG_MIN = -(1n << 63n);
const LONG_MAX = (1n << 63n) - 1n;

/** Math.addExact for 64-bit longs held in bigints. */
function addExact(a: bigint, b: bigint): bigint {
  const r = a + b;
  if (r > LONG_MAX || r < LONG_MIN) {
    throw new RangeError("long overflow");
  }
  return r;
}

/** Math.multiplyExact for 64-bit longs held in bigints. */
function multiplyExact(a: bigint, b: bigint): bigint {
  const r = a * b;
  if (r > LONG_MAX || r < LONG_MIN) {
    throw new RangeError("long overflow");
  }
  return r;
}

function compareKeyed(a: Keyed, b: Keyed): number {
  if (a.distance !== b.distance) {
    return a.distance < b.distance ? -1 : 1;
  }
  return a.index - b.index;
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
 * Coordinates are 32-bit ints; distances are exact 64-bit values held in bigints (a RangeError is thrown if a
 * squared distance would exceed the long range, which needs coordinates differing by more than about 2^31).
 *
 * Time Complexity: O(n log k)
 * Space Complexity: O(k)
 */
function kNearest(points: number[][], center: number[], k: number): number[][] {
  if (k <= 0) {
    return [];
  }

  const cx = BigInt(center[0]);
  const cy = BigInt(center[1]);
  // Max-heap: the worst kept entry (largest distance, then latest index) is on top.
  const heap = new PriorityQueue<Keyed>((a, b) => compareKeyed(b, a));
  for (let index = 0; index < points.length; index++) {
    const dx = BigInt(points[index][0]) - cx;
    const dy = BigInt(points[index][1]) - cy;
    const distance = addExact(multiplyExact(dx, dx), multiplyExact(dy, dy));
    heap.add({ distance, index, point: points[index] });
    if (heap.size > k) {
      heap.poll();
    }
  }

  const kept: Keyed[] = [];
  while (!heap.isEmpty()) {
    kept.push(heap.poll() as Keyed);
  }
  kept.sort(compareKeyed);
  return kept.map((entry) => entry.point);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function deepCopy(points: number[][]): number[][] {
  return points.map((p) => p.slice());
}

/** Java Arrays.deepEquals for int[][]. */
function deepEquals(a: number[][], b: number[][]): boolean {
  return a.length === b.length && a.every((row, i) => row.length === b[i].length && row.every((v, j) => v === b[i][j]));
}

/** Java Arrays.toString for int[]. */
function fmtArr(a: number[]): string {
  return `[${a.join(", ")}]`;
}

/** Java Arrays.deepToString for int[][]. */
function fmtDeep(a: number[][]): string {
  return `[${a.map(fmtArr).join(", ")}]`;
}

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function main(): void {
  const testCases: Array<[number[][], number[], number, number[][]]> = [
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
    check(number, ok, `center=${fmtArr(center)}, k=${k}, points=${fmtDeep(points)}`
      + ` | Expected: ${fmtDeep(expected)}, Got: ${fmtDeep(result)}`);
  }

  number++;
  const INT_MAX = 2147483647;
  const INT_MIN = -2147483648;
  const extreme = [[INT_MAX, INT_MAX], [INT_MIN, 0], [1, 1]];
  const nearest = kNearest(extreme, [0, 0], 2);
  check(number, deepEquals(nearest, [[1, 1], [INT_MIN, 0]]),
    `extreme int coordinates are handled with exact long distances | Got: ${fmtDeep(nearest)}`);

  number++;
  const rng = mulberry32(77);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const points: number[][] = [];
    const n = nextInt(30);
    for (let i = 0; i < n; i++) {
      points.push([nextInt(11) - 5, nextInt(11) - 5]);
    }
    const center = [nextInt(11) - 5, nextInt(11) - 5];
    const k = nextInt(35) - 2;
    // Oracle: stable full sort by squared distance (Array.prototype.sort is stable).
    const order = points.map((_, i) => i);
    const dist = (i: number): number =>
      (points[i][0] - center[0]) * (points[i][0] - center[0]) + (points[i][1] - center[1]) * (points[i][1] - center[1]);
    order.sort((x, y) => dist(x) - dist(y));
    const expectedSize = Math.max(0, Math.min(k, points.length));
    const expected: number[][] = [];
    for (let i = 0; i < expectedSize; i++) {
      expected.push(points[order[i]]);
    }
    if (!deepEquals(kNearest(points, center, k), expected)) {
      bad++;
    }
  }
  check(number, bad === 0, `500 seeded random point sets match a stable full sort | Mismatches: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
