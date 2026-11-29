/*
 * This problem was asked by Palantir.
 *
 * You are given a list of N numbers, in which each number is located at most
 * k places away from its sorted position. For example, if k = 1, a given
 * element at index 4 might end up at indices 3, 4, or 5.
 *
 * Come up with an algorithm that sorts this list in O(N log k) time.
 */

"use strict";

/** Default ordering for numbers and strings (like Comparable.compareTo). */
function defaultCompare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Minimal binary heap ordered by a comparator (smallest on top). The sift logic mirrors Java's PriorityQueue
 * (including heapify of an initial collection) so the comparison counts are comparable.
 */
class Heap {
  constructor(compare, initial = []) {
    this.compare = compare;
    this.items = initial.slice();
    for (let i = (this.items.length >> 1) - 1; i >= 0; i--) {
      this.siftDown(i, this.items[i]);
    }
  }

  isEmpty() {
    return this.items.length === 0;
  }

  peek() {
    return this.items.length === 0 ? null : this.items[0];
  }

  add(item) {
    const a = this.items;
    let k = a.length;
    a.push(item);
    while (k > 0) {
      const parent = (k - 1) >> 1;
      if (this.compare(item, a[parent]) >= 0) break;
      a[k] = a[parent];
      k = parent;
    }
    a[k] = item;
  }

  poll() {
    const a = this.items;
    if (a.length === 0) return null;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      this.siftDown(0, last);
    }
    return top;
  }

  siftDown(k, x) {
    const a = this.items;
    const n = a.length;
    const half = n >> 1;
    while (k < half) {
      let child = 2 * k + 1;
      if (child + 1 < n && this.compare(a[child], a[child + 1]) > 0) child++;
      if (this.compare(x, a[child]) <= 0) break;
      a[k] = a[child];
      k = child;
    }
    a[k] = x;
  }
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
 * Works for numbers, strings, or anything ordered by the optional comparator (default: < and >). Returns a
 * new sorted array. If the input is NOT k-sorted the output is not guaranteed to be sorted.
 * Throws RangeError for k < 0.
 *
 * Time Complexity: O(N log k)
 * Space Complexity: O(k)
 */
function sortKSorted(values, k, compare = defaultCompare) {
  if (k < 0) {
    throw new RangeError("k must not be negative");
  }
  const windowSize = Math.min(values.length, k + 1);
  const window = new Heap(compare, values.slice(0, windowSize));
  const result = [];
  for (let i = windowSize; i < values.length; i++) {
    const value = values[i];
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

/**
 * The smallest k for which `values` is k-sorted: how far an element must travel to reach its place,
 * taking equal elements in their original order (a stable sort decides each element's sorted position).
 */
function maxDisplacement(values) {
  const order = values.map((_, i) => i);
  order.sort((a, b) => defaultCompare(values[a], values[b])); // stable: ties keep original order
  let max = 0;
  for (let target = 0; target < order.length; target++) {
    max = Math.max(max, Math.abs(target - order[target]));
  }
  return max;
}

// --- Test Suite ---

/** A number that counts every comparison made on it. */
class Counted {
  constructor(value) {
    this.value = value;
  }

  static compare(a, b) {
    Counted.comparisons++;
    return defaultCompare(a.value, b.value);
  }
}
Counted.comparisons = 0;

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

function show(value) {
  if (Array.isArray(value)) return "[" + value.map(show).join(", ") + "]";
  return String(value);
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed | 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

const RNG = new Random(121);

/** Collections.shuffle equivalent (Fisher-Yates driven by the seeded PRNG). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

function kSortedList(n, k, distinct) {
  let pool = [];
  if (distinct) {
    const chosen = new Set();
    while (chosen.size < n) {
      chosen.add(RNG.nextInt(10 * n + 10));
    }
    pool = Array.from(chosen).sort((a, b) => a - b);
  } else {
    for (let i = 0; i < n; i++) {
      pool.push(RNG.nextInt(Math.trunc(n / 3) + 2));
    }
    pool.sort((a, b) => a - b);
  }
  const shuffled = [];
  for (let start = 0; start < n; start += k + 1) {
    const block = pool.slice(start, Math.min(n, start + k + 1));
    shuffle(block, RNG); // within a block of k + 1, nobody moves more than k places
    for (const v of block) {
      shuffled.push(v);
    }
  }
  return shuffled;
}

function runTests() {
  let result = sortKSorted([2, 1, 4, 3, 6, 5], 1);
  check(
    1,
    arraysEqual(result, [1, 2, 3, 4, 5, 6]),
    `the prompt's k = 1 case (each element one place off) | Got: ${show(result)}`
  );

  const testCases = [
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
    result = sortKSorted(values, k);
    check(
      number,
      arraysEqual(result, expected),
      `values=${show(values)}, k=${k} | Expected: ${show(expected)}, Got: ${show(result)}`
    );
  }

  number++;
  const original = [2, 1, 4, 3];
  sortKSorted(original, 1);
  check(number, arraysEqual(original, [2, 1, 4, 3]), "the input array is not modified");

  number++;
  check(number, throwsError(() => sortKSorted([1, 2], -1), RangeError), "negative k raises RangeError");

  number++;
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const n = RNG.nextInt(41);
    const k = RNG.nextInt(7);
    const values = kSortedList(n, k, RNG.nextDouble() < 0.5);
    const expected = values.slice().sort((a, b) => a - b);
    if (maxDisplacement(values) > k || !arraysEqual(sortKSorted(values, k), expected)) {
      bad++;
    }
  }
  check(
    number,
    bad === 0,
    `1000 seeded random k-sorted lists (with and without duplicates) come out exactly sorted | Bad: ${bad}`
  );

  number++;
  const n = 20000;
  const k = 3;
  const raw = kSortedList(n, k, true);
  const values = raw.map((v) => new Counted(v));
  Counted.comparisons = 0;
  const sortedCounted = sortKSorted(values, k, Counted.compare);
  const used = Counted.comparisons;
  const fullSortBound = n * (Math.log(n) / Math.log(2));
  const expected = raw.slice().sort((a, b) => a - b);
  let sortedOk = sortedCounted.length === n;
  for (let i = 0; sortedOk && i < n; i++) {
    sortedOk = sortedCounted[i].value === expected[i];
  }
  const ok = sortedOk && used < 5 * n * (Math.log(k + 1) / Math.log(2)) + 10 * n && used < fullSortBound / 2;
  check(
    number,
    ok,
    `N = ${n}, k = ${k}: ${used} comparisons, well under the ~${Math.trunc(fullSortBound)} an N log N sort needs`
  );

  number++;
  const words = sortKSorted(["b", "a", "d", "c"], 1);
  check(
    number,
    arraysEqual(words, ["a", "b", "c", "d"]) && sortKSorted([2, 1], 2147483647)[0] === 1,
    `generic overload sorts strings, and a huge k does not overflow | Got: ${show(words)}`
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
