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

export {};

/** Mirrors Java's IllegalArgumentException (tests check the exception type). */
class IllegalArgumentError extends Error {}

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

  peek(): T | undefined {
    return this.items[0];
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

/** Java Arrays.toString for double[] (integral values print with one decimal, like 3.0). */
function fmtDoubles(a: number[]): string {
  return `[${a.map((v) => (Number.isInteger(v) ? v.toFixed(1) : String(v))).join(", ")}]`;
}

/**
 * Sweep line from left to right over the x coordinates where something can change (every building's left and
 * right edge), keeping a max-heap of the buildings that have started. At each x:
 * 1. add every building starting at or before x;
 * 2. discard buildings from the top of the heap that have already ended (right <= x). Buildings buried below
 *    the top are removed lazily, only when they surface;
 * 3. the visible height is the top of the heap, or 0 if it is empty.
 * Emit [x, height] whenever the height differs from the previous one, so equal heights next to each other
 * (even from different buildings) do not produce a spurious point. The skyline starts at ground level and
 * always ends with a point at height 0.
 *
 * Buildings are [left, right, height] triples spanning [left, right) with left < right and height > 0
 * (otherwise IllegalArgumentError; a NaN is rejected too); coordinates and heights are doubles, so
 * integer and floating-point inputs both work. The input is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function getSkyline(buildings: number[][]): number[][] {
  for (const b of buildings) {
    if (!(b[0] < b[1]) || !(b[2] > 0)) {
      throw new IllegalArgumentError(`invalid building ${fmtDoubles(b)}`);
    }
  }

  const ordered = buildings.slice();
  ordered.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const xSet = new Set<number>();
  for (const b of ordered) {
    xSet.add(b[0] + 0); // + 0 turns -0 into 0 so both zeros are one coordinate
    xSet.add(b[1] + 0);
  }
  const xs = [...xSet].sort((a, b) => a - b);

  const skyline: number[][] = [];
  // Tallest first; among equal heights the one ending first.
  const heap = new PriorityQueue<number[]>((a, b) => (b[2] - a[2]) || (a[1] - b[1]));
  let index = 0;
  let previous = 0;
  for (const x of xs) {
    while (index < ordered.length && ordered[index][0] <= x) {
      heap.add(ordered[index]);
      index++;
    }
    while (!heap.isEmpty() && (heap.peek() as number[])[1] <= x) {
      heap.poll();
    }
    const top = heap.peek();
    const current = top === undefined ? 0 : top[2];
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
function getSkylineByColumns(buildings: number[][]): number[][] {
  const skyline: number[][] = [];
  if (buildings.length === 0) {
    return skyline;
  }
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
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

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java Arrays.deepEquals for double[][] (rows compared bitwise like Arrays.equals(double[], double[])). */
function deepEquals(a: number[][], b: number[][]): boolean {
  return a.length === b.length && a.every((row, i) => row.length === b[i].length && row.every((v, j) => Object.is(v, b[i][j])));
}

function same(actual: number[][], expected: number[][]): boolean {
  return deepEquals(actual, expected);
}

function show(points: number[][]): string {
  return "[" + points.map((pt) => `${fmt(pt[0])} -> ${fmt(pt[1])}`).join(", ") + "]";
}

function fmt(v: number): string {
  return String(v); // integral doubles print without a decimal point, others as-is (same as the Java helper)
}

function b(...values: number[]): number[][] {
  const result: number[][] = [];
  for (let i = 0; i < Math.trunc(values.length / 3); i++) {
    result.push([values[3 * i], values[3 * i + 1], values[3 * i + 2]]);
  }
  return result;
}

function p(...values: number[]): number[][] {
  const result: number[][] = [];
  for (let i = 0; i < Math.trunc(values.length / 2); i++) {
    result.push([values[2 * i], values[2 * i + 1]]);
  }
  return result;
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
  const promptBuildings = b(0, 15, 3, 4, 11, 5, 19, 23, 4);
  const promptExpected = p(0, 3, 4, 5, 11, 3, 15, 0, 19, 4, 23, 0);
  let result = getSkyline(promptBuildings);
  check(1, same(result, promptExpected), `prompt example | Expected: ${show(promptExpected)}, Got: ${show(result)}`);

  const testCases: Array<[string, number[][], number[][]]> = [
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
  for (const [name, input, expected] of testCases) {
    number++;
    result = getSkyline(input);
    check(number, same(result, expected), `${name} | Expected: ${show(expected)}, Got: ${show(result)}`);
  }

  number++;
  const errors: string[] = [];
  const invalid = [[3, 3, 5], [4, 2, 5], [0, 5, 0], [0, 5, -1], [0, 5, Number.NaN], [Number.NaN, 5, 1]];
  for (const badBuilding of invalid) {
    try {
      getSkyline([badBuilding]);
      errors.push(fmtDoubles(badBuilding));
    } catch (e: unknown) {
      if (!(e instanceof IllegalArgumentError)) {
        throw e;
      }
      // expected
    }
  }
  check(number, errors.length === 0, "empty or inverted spans and non-positive (or NaN) heights raise "
    + `IllegalArgumentException | Accepted: [${errors.join(", ")}]`);

  number++;
  const original = b(0, 15, 3, 4, 11, 5);
  const snapshot = [original[0].slice(), original[1].slice()];
  getSkyline(original);
  check(number, deepEquals(original, snapshot), "the input array is not modified");

  number++;
  const rng = mulberry32(108);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const data: number[][] = [];
    const n = nextInt(9);
    for (let i = 0; i < n; i++) {
      const left = nextInt(13);
      data.push([left, left + 1 + nextInt(8), 1 + nextInt(6)]);
    }
    const fast = getSkyline(data);
    const slow = getSkylineByColumns(data);
    if (!deepEquals(fast, slow)) {
      bad++;
    }
  }
  check(number, bad === 0, `1000 seeded random city blocks match the column-by-column oracle | Mismatches: ${bad}`);

  number++;
  const big: number[][] = [];
  for (let i = 0; i < 20_000; i++) {
    big.push([i, i + 5, ((i * 7919) % 100) + 1]);
  }
  result = getSkyline(big);
  let ok = result[result.length - 1][1] === 0;
  for (let i = 0; i + 1 < result.length; i++) {
    ok = ok && result[i][1] !== result[i + 1][1] && result[i][0] < result[i + 1][0];
  }
  check(number, ok, "20000 overlapping buildings: x strictly increasing, consecutive heights differ, ends at "
    + "ground level");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
