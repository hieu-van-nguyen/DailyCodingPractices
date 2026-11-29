/*
 * This problem was asked by Palantir.
 *
 * You are given a list of N numbers, in which each number is located at most
 * k places away from its sorted position. For example, if k = 1, a given
 * element at index 4 might end up at indices 3, 4, or 5.
 *
 * Come up with an algorithm that sorts this list in O(N log k) time.
 */

export {};

/** Minimal binary min-heap ordered by a comparator (stands in for Java's PriorityQueue). */
class MinHeap<T> {
  private readonly data: T[] = [];
  private readonly compare: (a: T, b: T) => number;

  constructor(items: T[], compare: (a: T, b: T) => number) {
    this.compare = compare;
    for (const item of items) {
      this.data.push(item);
    }
    for (let i = (this.data.length >> 1) - 1; i >= 0; i--) {
      this.siftDown(i);
    }
  }

  size(): number {
    return this.data.length;
  }

  isEmpty(): boolean {
    return this.data.length === 0;
  }

  peek(): T {
    return this.data[0] as T;
  }

  add(item: T): void {
    this.data.push(item);
    let i = this.data.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(this.data[i] as T, this.data[parent] as T) >= 0) {
        break;
      }
      this.swap(i, parent);
      i = parent;
    }
  }

  poll(): T {
    const top = this.data[0] as T;
    const last = this.data.pop() as T;
    if (this.data.length > 0) {
      this.data[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  private siftDown(start: number): void {
    let i = start;
    const n = this.data.length;
    for (;;) {
      const left = 2 * i + 1;
      const right = left + 1;
      let smallest = i;
      if (left < n && this.compare(this.data[left] as T, this.data[smallest] as T) < 0) {
        smallest = left;
      }
      if (right < n && this.compare(this.data[right] as T, this.data[smallest] as T) < 0) {
        smallest = right;
      }
      if (smallest === i) {
        return;
      }
      this.swap(i, smallest);
      i = smallest;
    }
  }

  private swap(a: number, b: number): void {
    const tmp = this.data[a] as T;
    this.data[a] = this.data[b] as T;
    this.data[b] = tmp;
  }
}

/** Natural ordering for numbers and strings (the Comparable of the Java version). */
function naturalCompare<T>(a: T, b: T): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * The element that belongs at sorted position i started at most k places away, so it is somewhere in the first
 * i + k + 1 elements. Keep a min-heap holding a sliding window of k + 1 elements. The smallest of the window
 * is guaranteed to be the next element of the sorted output: anything smaller would have to come from later
 * than k places ahead, which the guarantee rules out. Repeatedly: push the next input element and pop the
 * minimum (a combined push-pop that returns the new element at once when it is not larger than the window's
 * minimum), then drain the heap at the end.
 *
 * A heap of at most k + 1 elements makes each operation O(log k), so the whole sort is O(N log k), against
 * O(N log N) for an ordinary sort (and O(N) when k = 0).
 *
 * Returns a new sorted list. If the input is NOT k-sorted the output is not guaranteed to be sorted.
 * Throws an Error for k < 0. Elements are ordered by `compare` (natural order of numbers/strings by default).
 *
 * Time Complexity: O(N log k)
 * Space Complexity: O(k)
 */
function sortKSorted<T>(values: T[], k: number, compare: (a: T, b: T) => number = naturalCompare): T[] {
  if (k < 0) {
    throw new Error("k must not be negative");
  }
  const windowSize = Math.min(values.length, k + 1);
  const window = new MinHeap<T>(values.slice(0, windowSize), compare);
  const result: T[] = [];
  for (let i = windowSize; i < values.length; i++) {
    const value = values[i] as T;
    if (window.isEmpty() || compare(window.peek(), value) >= 0) {
      result.push(value); // the new value is no larger than the window's minimum
    } else {
      result.push(window.poll());
      window.add(value);
    }
  }
  while (!window.isEmpty()) {
    result.push(window.poll());
  }
  return result;
}

/** Convenience overload for int arrays; returns a new sorted array. */
function sortKSortedInts(values: number[], k: number): number[] {
  return sortKSorted(values, k);
}

/**
 * The smallest k for which `values` is k-sorted: how far an element must travel to reach its place,
 * taking equal elements in their original order (a stable sort decides each element's sorted position).
 */
function maxDisplacement(values: number[]): number {
  const order: number[] = [];
  for (let i = 0; i < values.length; i++) {
    order.push(i);
  }
  order.sort((a, b) => (values[a] as number) - (values[b] as number)); // stable: ties keep original order
  let max = 0;
  for (let target = 0; target < order.length; target++) {
    max = Math.max(max, Math.abs(target - (order[target] as number)));
  }
  return max;
}

// --- Test Suite ---

/** A number that counts every comparison made on it. */
class Counted {
  static comparisons = 0;
  readonly value: number;

  constructor(value: number) {
    this.value = value;
  }

  compareTo(other: Counted): number {
    Counted.comparisons++;
    return this.value < other.value ? -1 : this.value > other.value ? 1 : 0;
  }
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(121);

function nextInt(n: number): number {
  return Math.floor(rand() * n);
}

function fmt(a: unknown[]): string {
  return `[${a.join(", ")}]`;
}

function arraysEqual<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function sortedNumbers(a: number[]): number[] {
  return [...a].sort((x, y) => x - y);
}

function kSortedList(n: number, k: number, distinct: boolean): number[] {
  let pool: number[] = [];
  if (distinct) {
    const chosen = new Set<number>();
    while (chosen.size < n) {
      chosen.add(nextInt(10 * n + 10));
    }
    pool = sortedNumbers([...chosen]);
  } else {
    for (let i = 0; i < n; i++) {
      pool.push(nextInt(Math.floor(n / 3) + 2));
    }
    pool = sortedNumbers(pool);
  }
  const shuffled: number[] = [];
  for (let start = 0; start < n; start += k + 1) {
    const block = pool.slice(start, Math.min(n, start + k + 1));
    for (let i = block.length - 1; i > 0; i--) {
      // Fisher-Yates: within a block of k + 1, nobody moves more than k places
      const j = nextInt(i + 1);
      const tmp = block[i] as number;
      block[i] = block[j] as number;
      block[j] = tmp;
    }
    for (const v of block) {
      shuffled.push(v);
    }
  }
  return shuffled;
}

function main(): void {
  let result = sortKSortedInts([2, 1, 4, 3, 6, 5], 1);
  check(1, arraysEqual(result, [1, 2, 3, 4, 5, 6]),
    `the prompt's k = 1 case (each element one place off) | Got: ${fmt(result)}`);

  const testCases: [number[], number, number[]][] = [
    [[], 3, []],
    [[5], 0, [5]],
    [[1, 2, 3], 0, [1, 2, 3]],
    [[3, 1, 2], 2, [1, 2, 3]],
    [[3, 2, 1], 5, [1, 2, 3]], // k larger than the list: still a full sort
    [[2, 1, 2, 1, 3, 3], 1, [1, 1, 2, 2, 3, 3]],
    [[-1, -3, -2, 0, 5, 4], 1, [-3, -2, -1, 0, 4, 5]],
  ];
  let number = 1;
  for (const [values, k, expected] of testCases) {
    number++;
    result = sortKSortedInts(values, k);
    check(number, arraysEqual(result, expected),
      `values=${fmt(values)}, k=${k} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  number++;
  const original = [2, 1, 4, 3];
  sortKSortedInts(original, 1);
  check(number, arraysEqual(original, [2, 1, 4, 3]), "the input array is not modified");

  number++;
  try {
    sortKSortedInts([1, 2], -1);
    check(number, false, "k = -1 | Expected: Error");
  } catch (e: unknown) {
    check(number, e instanceof Error, "negative k raises an Error (Java: IllegalArgumentException)");
  }

  number++;
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const n = nextInt(41);
    const k = nextInt(7);
    const values = kSortedList(n, k, rand() < 0.5);
    const expected = sortedNumbers(values);
    if (maxDisplacement(values) > k || !arraysEqual(sortKSortedInts(values, k), expected)) {
      bad++;
    }
  }
  check(number, bad === 0,
    `1000 seeded random k-sorted lists (with and without duplicates) come out exactly sorted | Bad: ${bad}`);

  number++;
  const n = 20_000;
  const k = 3;
  const raw = kSortedList(n, k, true);
  const values = raw.map((v) => new Counted(v));
  Counted.comparisons = 0;
  const sortedCounted = sortKSorted(values, k, (a, b) => a.compareTo(b));
  const used = Counted.comparisons;
  const fullSortBound = n * (Math.log(n) / Math.log(2));
  const expected = sortedNumbers(raw);
  let sortedOk = sortedCounted.length === n;
  for (let i = 0; sortedOk && i < n; i++) {
    sortedOk = (sortedCounted[i] as Counted).value === expected[i];
  }
  const ok = sortedOk && used < 5 * n * (Math.log(k + 1) / Math.log(2)) + 10 * n && used < fullSortBound / 2;
  check(number, ok, `N = ${n}, k = ${k}: ${used} comparisons, well under the ~${Math.trunc(fullSortBound)} `
    + "an N log N sort needs");

  number++;
  const words = sortKSorted(["b", "a", "d", "c"], 1);
  check(number, arraysEqual(words, ["a", "b", "c", "d"]) && (sortKSortedInts([2, 1], 2147483647)[0] === 1),
    `generic overload sorts strings, and a huge k does not overflow | Got: ${fmt(words)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
