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

"use strict";

/** Minimal binary heap ordered by a comparator (negative = a before b), standing in for PriorityQueue. */
class Heap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  isEmpty() {
    return this.items.length === 0;
  }

  peek() {
    return this.items[0];
  }

  add(value) {
    const items = this.items;
    items.push(value);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll() {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let best = i;
        if (l < items.length && this.compare(items[l], items[best]) < 0) best = l;
        if (r < items.length && this.compare(items[r], items[best]) < 0) best = r;
        if (best === i) break;
        [items[i], items[best]] = [items[best], items[i]];
        i = best;
      }
    }
    return top;
  }
}

/** Mutable state of the two-heap window (heaps, lazy-delete counters and live sizes). */
class Window {
  constructor() {
    this.low = new Heap((a, b) => b - a); // max-heap: smaller half
    this.high = new Heap((a, b) => a - b); // min-heap: larger half
    this.delayed = new Map();
    this.lowSize = 0;
    this.highSize = 0;
  }

  prune(heap) {
    while (!heap.isEmpty() && (this.delayed.get(heap.peek()) || 0) > 0) {
      this.delayed.set(heap.peek(), this.delayed.get(heap.peek()) - 1);
      heap.poll();
    }
  }

  rebalance() {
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

  add(value) {
    if (this.low.isEmpty() || value <= this.low.peek()) {
      this.low.add(value);
      this.lowSize++;
    } else {
      this.high.add(value);
      this.highSize++;
    }
    this.rebalance();
  }

  remove(value) {
    this.delayed.set(value, (this.delayed.get(value) || 0) + 1);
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
 * Returns the array of medians as numbers (an odd-size window gives the element itself, an even-size one
 * the average of the two middle values). k must be positive (RangeError otherwise);
 * if k is larger than the array the result is empty. NaN values are rejected with
 * RangeError (they have no order); -0 is treated as 0.
 *
 * Time Complexity: O(n log k)
 * Space Complexity: O(k) live items, plus stale entries awaiting removal
 */
function slidingWindowMedians(arr, k) {
  if (!(k >= 1)) {
    throw new RangeError("k must be a positive integer");
  }
  const n = arr.length;
  const values = new Array(n);
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(arr[i])) {
      throw new RangeError("values must not be NaN");
    }
    values[i] = arr[i] + 0; // turns -0 into 0 so equal values hash and compare alike
  }
  if (k > n) {
    return [];
  }

  const w = new Window();
  for (let i = 0; i < k; i++) {
    w.add(values[i]);
  }
  const result = new Array(n - k + 1);
  result[0] = median(w, k);
  for (let i = k; i < n; i++) {
    w.add(values[i]);
    w.remove(values[i - k]);
    result[i - k + 1] = median(w, k);
  }
  return result;
}

function median(w, k) {
  return k % 2 === 1 ? w.low.peek() : (w.low.peek() + w.high.peek()) / 2;
}

/** Formats a value like the prompt: whole numbers without a decimal point. */
function show(value) {
  return Number.isInteger(value) && Math.abs(value) < 1e15 ? String(Math.trunc(value)) : String(value);
}

function showWindow(arr, start, k) {
  let sb = "[";
  for (let i = start; i < start + k; i++) {
    sb += (i > start ? ", " : "") + show(arr[i]);
  }
  return sb + "]";
}

/** Print each median with the window it belongs to, as in the prompt. */
function printWindowMedians(arr, k) {
  const medians = slidingWindowMedians(arr, k);
  for (let start = 0; start < medians.length; start++) {
    console.log(show(medians[start]) + " <- median of " + showWindow(arr, start, k));
  }
}

/** Independent oracle: sort every window. */
function slidingWindowMediansBySorting(arr, k) {
  const count = Math.max(0, arr.length - k + 1);
  const result = new Array(count);
  for (let start = 0; start < count; start++) {
    const window = arr.slice(start, start + k).sort((a, b) => a - b);
    result[start] = k % 2 === 1 ? window[(k - 1) / 2] : (window[k / 2 - 1] + window[k / 2]) / 2;
  }
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Formats a list like Java's Arrays.toString (without Java's trailing ".0" on whole doubles). */
function fmt(list) {
  return `[${list.join(", ")}]`;
}

/** Numeric (not bitwise) equality, so 0 and -0 compare equal as they do in Python. */
function sameValues(a, b) {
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

function rejects(values, k) {
  try {
    slidingWindowMedians(values, k);
    return false;
  } catch (e) {
    return e instanceof RangeError;
  }
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

function runTests() {
  const arr = [-1, 5, 13, 8, 2, 3, 3, 1];
  const result = slidingWindowMedians(arr, 3);
  check(1, sameValues(result, [5, 8, 8, 3, 3, 3]),
    "prompt example, k=3 | Expected: [5, 8, 8, 3, 3, 3], Got: " + fmt(result));

  // Capture console.log output of printWindowMedians.
  const originalLog = console.log;
  const lines = [];
  console.log = (line) => lines.push(line);
  try {
    printWindowMedians(arr, 3);
  } finally {
    console.log = originalLog;
  }
  const expectedOutput = "5 <- median of [-1, 5, 13]\n8 <- median of [5, 13, 8]\n8 <- median of [13, 8, 2]\n"
    + "3 <- median of [8, 2, 3]\n3 <- median of [2, 3, 3]\n3 <- median of [3, 3, 1]\n";
  check(2, lines.map((line) => line + "\n").join("") === expectedOutput,
    "the printed output matches the prompt line by line");

  const values = [
    [1, 2, 3, 4], [1, 2, 3, 4], [5], [4, 4, 4, 4], [1, 2], [],
    [INT_MAX, INT_MAX], [1, 3, -1, -3, 5, 3, 6, 7],
  ];
  const ks = [2, 4, 1, 2, 3, 1, 2, 3];
  const expecteds = [
    [1.5, 2.5, 3.5], [2.5], [5], [4, 4, 4], [], [], [INT_MAX], [1, -1, -1, 3, 5, 6],
  ];
  let number = 2;
  for (let i = 0; i < values.length; i++) {
    number++;
    const got = slidingWindowMedians(values[i], ks[i]);
    check(number, sameValues(got, expecteds[i]) && sameValues(expecteds[i], slidingWindowMediansBySorting(values[i], ks[i])),
      `${fmt(values[i])}, k=${ks[i]} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(got)}`);
  }

  // The Python test also feeds non-integer / non-numeric k; Java's type system rules those out, so the
  // nearest meaningful cases are k below 1 (including Integer.MIN_VALUE) and NaN values.
  number++;
  const allRejected = rejects([1, 2, 3], 0) && rejects([1, 2, 3], -2) && rejects([1, 2, 3], INT_MIN)
    && rejects([1, NaN, 3], 2);
  check(number, allRejected, "k below 1 (and NaN values) raise IllegalArgumentException");

  number++;
  const rng = new SeededRandom(183);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const v = new Array(rng.nextInt(26));
    for (let i = 0; i < v.length; i++) {
      v[i] = rng.nextInt(13) - 6;
    }
    const k = 1 + rng.nextInt(8);
    if (!sameValues(slidingWindowMedians(v, k), slidingWindowMediansBySorting(v, k))) {
      bad++;
    }
  }
  check(number, bad === 0, "2000 seeded random arrays (many duplicate values) match sorting each window | Bad: " + bad);

  number++;
  const floats = new Array(300);
  for (let i = 0; i < floats.length; i++) {
    floats[i] = rng.nextDouble() * 200 - 100;
  }
  let ok = true;
  for (const k of [1, 2, 5, 50, 299, 300]) {
    ok = sameValues(slidingWindowMedians(floats, k), slidingWindowMediansBySorting(floats, k)) && ok;
  }
  check(number, ok, "floats, window sizes from 1 to the whole array");

  number++;
  const n = 100000;
  const big = new Array(n);
  for (let i = 0; i < n; i++) {
    big[i] = (i * 7919) % 10007;
  }
  const bigResult = slidingWindowMedians(big, 1001);
  const firstWindow = slidingWindowMediansBySorting(big.slice(0, 1001), 1001);
  const lastWindow = slidingWindowMediansBySorting(big.slice(n - 1001, n), 1001);
  check(number, bigResult.length === n - 1000 && bigResult[0] === firstWindow[0]
    && bigResult[bigResult.length - 1] === lastWindow[0],
  n + " elements with a window of 1001 in O(n log k) (first and last windows checked)");

  // Extra (Java): -0 and 0 are the same value, and a huge k simply gives no windows.
  number++;
  check(number, sameValues(slidingWindowMedians([-0, 0, -0, 1], 2), [0, 0, 0.5])
    && slidingWindowMedians([1, 2, 3], INT_MAX).length === 0,
  "-0.0 equals 0.0 in the lazy-deletion bookkeeping; k larger than the array gives no medians");

  if (failures > 0) process.exitCode = 1;
}

runTests();
