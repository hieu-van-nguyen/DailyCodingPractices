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

"use strict";

/** Thrown when a value is requested from an empty structure (Java's NoSuchElementException). */
class NoSuchElementError extends Error {}

/** Minimal binary heap ordered by a comparator (smallest per comparator on top). */
class Heap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  size() {
    return this.items.length;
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
    const n = a.length;
    if (n > 0) {
      let k = 0;
      const half = n >> 1;
      while (k < half) {
        let child = 2 * k + 1;
        if (child + 1 < n && this.compare(a[child], a[child + 1]) > 0) child++;
        if (this.compare(last, a[child]) <= 0) break;
        a[k] = a[child];
        k = child;
      }
      a[k] = last;
    }
    return top;
  }
}

class RunningMedian {
  // Max-heap of the smaller half (never smaller than the larger half) and min-heap of the larger half.
  // Comparators are used instead of negating values, so the int minimum is safe.
  constructor() {
    this.low = new Heap((a, b) => (a < b ? 1 : a > b ? -1 : 0));
    this.high = new Heap((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  }

  /**
   * Pushes the number through the lower half into the upper half, then moves one element back if the upper half
   * became larger, so the lower half always holds the same number of elements as the upper half or one more.
   *
   * Time Complexity: O(log n) per insertion
   * Space Complexity: O(n) total across all insertions
   */
  insert(num) {
    this.low.add(num);
    this.high.add(this.low.poll());

    if (this.high.size() > this.low.size()) {
      this.low.add(this.high.poll());
    }
  }

  /**
   * Median of everything inserted so far: the middle element, or the average of the two middle elements for an
   * even count. Throws NoSuchElementError when nothing was inserted (Python raises IndexError).
   *
   * Time Complexity: O(1)
   */
  median() {
    if (this.low.size() === 0) {
      throw new NoSuchElementError("no numbers inserted yet");
    }
    if (this.low.size() > this.high.size()) {
      return this.low.peek();
    }
    const total = this.low.peek() + this.high.peek();
    return total / 2;
  }
}

function runningMedians(stream) {
  const rm = new RunningMedian();
  const medians = new Array(stream.length);
  for (let i = 0; i < stream.length; i++) {
    rm.insert(stream[i]);
    medians[i] = rm.median();
  }
  return medians;
}

// --- Test Suite ---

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

function runTests() {
  const streams = [[2, 1, 5, 7, 2, 0, 5], [5], [1, 2], [3, 1, 2]];
  const expecteds = [[2, 1.5, 2, 3.5, 2, 2, 2], [5], [1, 1.5], [3, 2, 2]];
  let number = 0;
  for (let i = 0; i < streams.length; i++) {
    number++;
    const result = runningMedians(streams[i]);
    // The Python test also compares int-vs-float types; here values are compared exactly (halves are
    // exactly representable in a double).
    check(
      number,
      arraysEqual(result, expecteds[i]),
      `Input: ${show(streams[i])} | Expected: ${show(expecteds[i])}, Got: ${show(result)}`
    );
  }

  number++;
  const emptyFails = throwsError(() => new RunningMedian().median(), NoSuchElementError);
  check(number, emptyFails, "median() with nothing inserted raises NoSuchElementError");

  number++;
  const INT_MAX = 2147483647;
  const INT_MIN = -2147483648;
  const extremes = runningMedians([INT_MIN, INT_MAX, INT_MAX, INT_MIN]);
  const expectedExtremes = [INT_MIN, -0.5, INT_MAX, -0.5];
  check(
    number,
    arraysEqual(extremes, expectedExtremes),
    `extreme int values neither overflow nor mis-order | Got: ${show(extremes)}`
  );

  number++;
  const rng = new Random(33);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const stream = Array.from({ length: 1 + rng.nextInt(40) }, () => 0);
    for (let i = 0; i < stream.length; i++) {
      stream[i] = rng.nextInt(41) - 20;
    }
    const result = runningMedians(stream);
    for (let i = 0; i < stream.length; i++) {
      const prefix = stream.slice(0, i + 1).sort((a, b) => a - b);
      const mid = Math.trunc(prefix.length / 2);
      const expected = prefix.length % 2 === 1 ? prefix[mid] : (prefix[mid - 1] + prefix[mid]) / 2;
      if (result[i] !== expected) {
        bad++;
      }
    }
  }
  check(number, bad === 0, `300 seeded random streams match sorting every prefix | Mismatches: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
