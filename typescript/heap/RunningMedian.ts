/*
 * This problem was asked by Microsoft.
 *
 * Compute the running median of a sequence of numbers. That is, given a
 * stream of numbers, print out the median of the list so far on each new
 * element.
 *
 * Recall that the median of an even-numbered list is the average of the
 * two middle numbers.
 *
 * For example, given the sequence [2, 1, 5, 7, 2, 0, 5], your algorithm
 * should print out:
 *
 * 2
 * 1.5
 * 2
 * 3.5
 * 2
 * 2
 * 2
 */

export {};

/** Mirrors Java's NoSuchElementException. */
class NoSuchElementError extends Error {}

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

class RunningMedian {
  // Max-heap of the smaller half (never smaller than the larger half) and min-heap of the larger half.
  // Comparators are used instead of negating values, so the int32 extremes are safe. Values are int32 and
  // every sum of two stays far below 2^53, so plain numbers are exact.
  private readonly low = new PriorityQueue<number>((a, b) => (a < b ? 1 : a > b ? -1 : 0));
  private readonly high = new PriorityQueue<number>((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  /**
   * Pushes the number through the lower half into the upper half, then moves one element back if the upper half
   * became larger, so the lower half always holds the same number of elements as the upper half or one more.
   *
   * Time Complexity: O(log n) per insertion
   * Space Complexity: O(n) total across all insertions
   */
  insert(num: number): void {
    this.low.add(num);
    this.high.add(this.low.poll() as number);

    if (this.high.size > this.low.size) {
      this.low.add(this.high.poll() as number);
    }
  }

  /**
   * Median of everything inserted so far: the middle element, or the average of the two middle elements for an
   * even count. Throws an Error (Java's NoSuchElementException) when nothing was inserted (Python raises
   * IndexError).
   *
   * Time Complexity: O(1)
   */
  median(): number {
    const lowTop = this.low.peek();
    if (lowTop === undefined) {
      throw new NoSuchElementError("no numbers inserted yet");
    }
    if (this.low.size > this.high.size) {
      return lowTop;
    }
    const total = lowTop + (this.high.peek() as number);
    return total / 2;
  }
}

function runningMedians(stream: number[]): number[] {
  const rm = new RunningMedian();
  const medians: number[] = new Array(stream.length);
  for (let i = 0; i < stream.length; i++) {
    rm.insert(stream[i]);
    medians[i] = rm.median();
  }
  return medians;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java Arrays.equals for double[] (bitwise: distinguishes 0.0 from -0.0, NaN equals NaN). */
function doublesEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
}

/** Java Double.toString-style for the values used here. */
function fmtD(v: number): string {
  return Number.isInteger(v) ? v.toFixed(1) : String(v);
}

function fmtDoubles(a: number[]): string {
  return `[${a.map(fmtD).join(", ")}]`;
}

function fmtInts(a: number[]): string {
  return `[${a.join(", ")}]`;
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
  const streams = [[2, 1, 5, 7, 2, 0, 5], [5], [1, 2], [3, 1, 2]];
  const expecteds = [[2, 1.5, 2, 3.5, 2, 2, 2], [5], [1, 1.5], [3, 2, 2]];
  let number = 0;
  for (let i = 0; i < streams.length; i++) {
    number++;
    const result = runningMedians(streams[i]);
    // The Python test also compares int-vs-float types; here values are compared exactly (halves are
    // exactly representable in a double).
    check(number, doublesEqual(result, expecteds[i]), `Input: ${fmtInts(streams[i])}`
      + ` | Expected: ${fmtDoubles(expecteds[i])}, Got: ${fmtDoubles(result)}`);
  }

  number++;
  let emptyFails = false;
  try {
    new RunningMedian().median();
  } catch (e: unknown) {
    emptyFails = e instanceof NoSuchElementError;
  }
  check(number, emptyFails, "median() with nothing inserted raises NoSuchElementException");

  number++;
  const INT_MAX = 2147483647;
  const INT_MIN = -2147483648;
  const extremes = runningMedians([INT_MIN, INT_MAX, INT_MAX, INT_MIN]);
  const expectedExtremes = [INT_MIN, -0.5, INT_MAX, -0.5];
  check(number, doublesEqual(extremes, expectedExtremes),
    `extreme int values neither overflow nor mis-order | Got: ${fmtDoubles(extremes)}`);

  number++;
  const rng = mulberry32(33);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const stream: number[] = [];
    const n = 1 + nextInt(40);
    for (let i = 0; i < n; i++) {
      stream.push(nextInt(41) - 20);
    }
    const result = runningMedians(stream);
    for (let i = 0; i < stream.length; i++) {
      const prefix = stream.slice(0, i + 1).sort((x, y) => x - y);
      const half = Math.trunc(prefix.length / 2);
      const expected = prefix.length % 2 === 1 ? prefix[half] : (prefix[half - 1] + prefix[half]) / 2;
      if (result[i] !== expected) {
        bad++;
      }
    }
  }
  check(number, bad === 0, `300 seeded random streams match sorting every prefix | Mismatches: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
