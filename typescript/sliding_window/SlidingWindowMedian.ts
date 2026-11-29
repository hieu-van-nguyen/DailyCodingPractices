/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers arr and a window of size k, print out the median of each window of size k starting from the left and moving right by one position each time.
 *
 * For example, given the following array and k = 3:
 *
 * [-1, 5, 13, 8, 2, 3, 3, 1]
 * Your function should print out the following:
 *
 * 5 <- median of [-1, 5, 13]
 * 8 <- median of [5, 13, 8]
 * 8 <- median of [13, 8, 2]
 * 3 <- median of [8, 2, 3]
 * 3 <- median of [2, 3, 3]
 * 3 <- median of [3, 3, 1]
 * Recall that the median of an even-sized list is the average of the two middle numbers.
 */

export {};

/** Minimal binary heap ordered by a comparator (the top is the element that sorts first). */
class Heap {
  private readonly items: number[] = [];
  private readonly compare: (a: number, b: number) => number;

  constructor(compare: (a: number, b: number) => number) {
    this.compare = compare;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  peek(): number {
    const top = this.items[0];
    if (top === undefined) {
      throw new Error("heap is empty");
    }
    return top;
  }

  add(value: number): void {
    const items = this.items;
    let i = items.length;
    items.push(value);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(value, items[parent] as number) >= 0) {
        break;
      }
      items[i] = items[parent] as number;
      i = parent;
    }
    items[i] = value;
  }

  poll(): number {
    const items = this.items;
    const top = this.peek();
    const last = items.pop() as number;
    if (items.length > 0) {
      let i = 0;
      const half = items.length >> 1;
      while (i < half) {
        let child = 2 * i + 1;
        const right = child + 1;
        if (right < items.length && this.compare(items[right] as number, items[child] as number) < 0) {
          child = right;
        }
        if (this.compare(last, items[child] as number) <= 0) {
          break;
        }
        items[i] = items[child] as number;
        i = child;
      }
      items[i] = last;
    }
    return top;
  }
}

/** Mutable state of the two-heap window (heaps, lazy-delete counters and live sizes). */
class Window {
  readonly low = new Heap((a, b) => b - a); // max-heap: smaller half
  readonly high = new Heap((a, b) => a - b); // min-heap: larger half
  readonly delayed = new Map<number, number>();
  lowSize = 0;
  highSize = 0;

  prune(heap: Heap): void {
    while (!heap.isEmpty() && (this.delayed.get(heap.peek()) ?? 0) > 0) {
      const top = heap.peek();
      this.delayed.set(top, (this.delayed.get(top) ?? 0) - 1);
      heap.poll();
    }
  }

  rebalance(): void {
    if (this.lowSize > this.highSize + 1) {
      this.high.add(this.low.poll());
      this.lowSize--;
      this.highSize++;
      this.prune(this.low);
    } else if (this.lowSize < this.highSize) {
      this.low.add(this.high.poll());
      this.highSize--;
      this.lowSize++;
      this.prune(this.high);
    }
  }

  add(value: number): void {
    if (this.low.isEmpty() || value <= this.low.peek()) {
      this.low.add(value);
      this.lowSize++;
    } else {
      this.high.add(value);
      this.highSize++;
    }
    this.rebalance();
  }

  remove(value: number): void {
    this.delayed.set(value, (this.delayed.get(value) ?? 0) + 1);
    if (value <= this.low.peek()) {
      this.lowSize--;
      if (value === this.low.peek()) {
        this.prune(this.low);
      }
    } else {
      this.highSize--;
      if (!this.high.isEmpty() && value === this.high.peek()) {
        this.prune(this.high);
      }
    }
    this.rebalance();
  }
}

/**
 * Two heaps hold the current window: `low` is a max-heap with the smaller half and `high` a
 * min-heap with the larger half, kept so that low has either as many items as high or one more. The median
 * is then low's top (odd k) or the average of both tops (even k). Sliding the window by one adds the new
 * element to the right heap, removes the old one and rebalances. Removing from the middle of a heap is
 * O(k), so removal is LAZY: the outgoing value is only recorded in a `delayed` counter and its stale
 * entry is discarded when it reaches the top of its heap; the heap sizes that matter are tracked separately
 * as counts of live (non-delayed) items. Each element is pushed and popped at most once.
 *
 * Returns the array of medians (an odd-size window gives the element itself, an even-size one
 * the average of the two middle values). k must be positive (Error otherwise);
 * if k is larger than the array the result is empty. NaN values are rejected with
 * Error (they have no order); -0 is treated as 0.
 *
 * Time Complexity: O(n log k)
 * Space Complexity: O(k) live items, plus stale entries awaiting removal
 */
function slidingWindowMedians(arr: readonly number[], k: number): number[] {
  if (k < 1) {
    throw new Error("k must be a positive integer");
  }
  const n = arr.length;
  const values: number[] = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    const v = arr[i] as number;
    if (Number.isNaN(v)) {
      throw new Error("values must not be NaN");
    }
    values[i] = v + 0; // turns -0 into 0 so equal values hash and compare alike
  }
  if (k > n) {
    return [];
  }

  const w = new Window();
  for (let i = 0; i < k; i++) {
    w.add(values[i] as number);
  }
  const result: number[] = new Array<number>(n - k + 1).fill(0);
  result[0] = median(w, k);
  for (let i = k; i < n; i++) {
    w.add(values[i] as number);
    w.remove(values[i - k] as number);
    result[i - k + 1] = median(w, k);
  }
  return result;
}

function median(w: Window, k: number): number {
  return k % 2 === 1 ? w.low.peek() : (w.low.peek() + w.high.peek()) / 2;
}

/** Integral medians print without a fraction (like Java's Long.toString), others as-is. */
function show(value: number): string {
  return String(value);
}

function showWindow(arr: readonly number[], start: number, k: number): string {
  let sb = "[";
  for (let i = start; i < start + k; i++) {
    sb += (i > start ? ", " : "") + show(arr[i] as number);
  }
  return sb + "]";
}

/** Print each median with the window it belongs to, as in the prompt (`log` is injectable for tests). */
function printWindowMedians(
  arr: readonly number[],
  k: number,
  log: (s: string) => void = (s) => console.log(s),
): void {
  const medians = slidingWindowMedians(arr, k);
  for (let start = 0; start < medians.length; start++) {
    log(`${show(medians[start] as number)} <- median of ${showWindow(arr, start, k)}`);
  }
}

/** Independent oracle: sort every window. */
function slidingWindowMediansBySorting(arr: readonly number[], k: number): number[] {
  const count = Math.max(0, arr.length - k + 1);
  const result: number[] = new Array<number>(count).fill(0);
  for (let start = 0; start < count; start++) {
    const window = arr.slice(start, start + k).sort((a, b) => a - b);
    result[start] =
      k % 2 === 1
        ? (window[Math.floor(k / 2)] as number)
        : ((window[k / 2 - 1] as number) + (window[k / 2] as number)) / 2;
  }
  return result;
}

// --- Test Suite ---

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java-style double rendering: integral values print with ".0". */
function jd(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

/** Java Arrays.toString for a double[]. */
function fmt(values: readonly number[]): string {
  return `[${values.map(jd).join(", ")}]`;
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Numeric equality, so 0 and -0 compare equal as they do in Python. */
function sameValues(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function d(...values: number[]): number[] {
  return values;
}

function rejects(values: readonly number[], k: number): boolean {
  try {
    slidingWindowMedians(values, k);
    return false;
  } catch (expected: unknown) {
    return expected instanceof Error;
  }
}

function main(): void {
  const arr = [-1, 5, 13, 8, 2, 3, 3, 1];
  const result = slidingWindowMedians(arr, 3);
  check(
    1,
    sameValues(result, d(5, 8, 8, 3, 3, 3)),
    `prompt example, k=3 | Expected: [5, 8, 8, 3, 3, 3], Got: ${fmt(result)}`,
  );

  const lines: string[] = [];
  printWindowMedians(arr, 3, (s) => lines.push(s));
  const expectedOutput =
    "5 <- median of [-1, 5, 13]\n8 <- median of [5, 13, 8]\n8 <- median of [13, 8, 2]\n" +
    "3 <- median of [8, 2, 3]\n3 <- median of [2, 3, 3]\n3 <- median of [3, 3, 1]\n";
  check(2, lines.map((l) => l + "\n").join("") === expectedOutput, "the printed output matches the prompt line by line");

  const values: number[][] = [
    d(1, 2, 3, 4),
    d(1, 2, 3, 4),
    d(5),
    d(4, 4, 4, 4),
    d(1, 2),
    d(),
    d(2147483647, 2147483647),
    d(1, 3, -1, -3, 5, 3, 6, 7),
  ];
  const ks = [2, 4, 1, 2, 3, 1, 2, 3];
  const expecteds: number[][] = [
    d(1.5, 2.5, 3.5),
    d(2.5),
    d(5),
    d(4, 4, 4),
    d(),
    d(),
    d(2147483647),
    d(1, -1, -1, 3, 5, 6),
  ];
  let number = 2;
  for (let i = 0; i < values.length; i++) {
    number++;
    const v = values[i] as number[];
    const k = ks[i] as number;
    const expected = expecteds[i] as number[];
    const got = slidingWindowMedians(v, k);
    check(
      number,
      sameValues(got, expected) && sameValues(expected, slidingWindowMediansBySorting(v, k)),
      `${fmt(v)}, k=${k} | Expected: ${fmt(expected)}, Got: ${fmt(got)}`,
    );
  }

  // Non-integer / non-numeric k is ruled out by the types; the nearest meaningful cases are k below 1
  // (including Integer.MIN_VALUE) and NaN values.
  number++;
  const allRejected =
    rejects(d(1, 2, 3), 0) &&
    rejects(d(1, 2, 3), -2) &&
    rejects(d(1, 2, 3), -2147483648) &&
    rejects(d(1, Number.NaN, 3), 2);
  check(number, allRejected, "k below 1 (and NaN values) raise an Error");

  number++;
  const rng = mulberry32(183);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const v: number[] = [];
    const len = nextInt(rng, 26);
    for (let i = 0; i < len; i++) {
      v.push(nextInt(rng, 13) - 6);
    }
    const k = 1 + nextInt(rng, 8);
    if (!sameValues(slidingWindowMedians(v, k), slidingWindowMediansBySorting(v, k))) {
      bad++;
    }
  }
  check(number, bad === 0, `2000 seeded random arrays (many duplicate values) match sorting each window | Bad: ${bad}`);

  number++;
  const floats: number[] = [];
  for (let i = 0; i < 300; i++) {
    floats.push(rng() * 200 - 100);
  }
  let ok = true;
  for (const k of [1, 2, 5, 50, 299, 300]) {
    ok = sameValues(slidingWindowMedians(floats, k), slidingWindowMediansBySorting(floats, k)) && ok;
  }
  check(number, ok, "floats, window sizes from 1 to the whole array");

  number++;
  const n = 100_000;
  const big: number[] = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    big[i] = (i * 7919) % 10007; // i * 7919 < 2^53, so number is exact
  }
  const bigResult = slidingWindowMedians(big, 1001);
  const firstWindow = slidingWindowMediansBySorting(big.slice(0, 1001), 1001);
  const lastWindow = slidingWindowMediansBySorting(big.slice(n - 1001, n), 1001);
  check(
    number,
    bigResult.length === n - 1000 &&
      bigResult[0] === firstWindow[0] &&
      bigResult[bigResult.length - 1] === lastWindow[0],
    `${n} elements with a window of 1001 in O(n log k) (first and last windows checked)`,
  );

  // Extra (Java): -0 and 0 are the same value, and a huge k simply gives no windows.
  number++;
  check(
    number,
    sameValues(slidingWindowMedians(d(-0, 0, -0, 1), 2), d(0, 0, 0.5)) &&
      slidingWindowMedians(d(1, 2, 3), 2147483647).length === 0,
    "-0.0 equals 0.0 in the lazy-deletion bookkeeping; k larger than the array gives no medians",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
