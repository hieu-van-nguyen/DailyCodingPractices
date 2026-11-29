/*
 * This problem was asked by Uber.
 *
 * Implement a 2D iterator class. It will be initialized with an array of
 * arrays, and should implement the following methods:
 *
 * next(): returns the next element in the array of arrays. If there are no
 * more elements, raise an exception.
 * hasNext(): returns whether or not the iterator still has elements left.
 * For example, given the input [[1, 2], [3], [], [4, 5, 6]], calling
 * next() repeatedly should output 1, 2, 3, 4, 5, 6.
 *
 * Do not use flatten or otherwise clone the arrays. Some of the arrays can
 * be empty
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/** Thrown by next() when nothing is left (Java's NoSuchElementException, Python's StopIteration). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/**
 * Holds a reference to the original array of arrays plus two cursors: which row we're in and which column inside
 * it. Nothing is copied or flattened -- elements are read straight from the caller's arrays when asked for -- so
 * changes the caller makes before the cursor reaches a row are visible.
 *
 * `advance` moves the cursors forward past any exhausted or empty rows, leaving them on a real element
 * (or past the last row). hasNext() and next() both call it, so empty rows anywhere (leading, trailing,
 * consecutive) are skipped.
 *
 * next() throws NoSuchElementError (the Python StopIteration) when nothing is left. The class also implements
 * the JS iterator protocol ([Symbol.iterator]), so it works in for...of loops and spreads.
 *
 * Time Complexity: O(1) amortized per call (each empty row is skipped once over the iterator's lifetime)
 * Space Complexity: O(1)
 */
class Iterator2D {
  #arrays;
  #row = 0;
  #col = 0;

  constructor(arrays) {
    this.#arrays = arrays;
  }

  #advance() {
    while (this.#row < this.#arrays.length && this.#col >= this.#arrays[this.#row].length) {
      this.#row++;
      this.#col = 0;
    }
  }

  hasNext() {
    this.#advance();
    return this.#row < this.#arrays.length;
  }

  next() {
    if (!this.hasNext()) {
      throw new NoSuchElementError("no more elements");
    }
    const value = this.#arrays[this.#row][this.#col];
    this.#col++;
    return value;
  }

  *[Symbol.iterator]() {
    while (this.hasNext()) {
      yield this.next();
    }
  }

  /** Collects everything the iterator still holds, in order. */
  static drain(iterator) {
    const values = [];
    while (iterator.hasNext()) {
      values.push(iterator.next());
    }
    return values;
  }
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
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function show(list) {
  return `[${list.map((v) => (typeof v === "string" ? JSON.stringify(v) : String(v))).join(", ")}]`;
}

function runTests() {
  const drain = Iterator2D.drain;

  let result = drain(new Iterator2D([[1, 2], [3], [], [4, 5, 6]]));
  check(1, isDeepStrictEqual(result, [1, 2, 3, 4, 5, 6]), `prompt example | Expected: [1, 2, 3, 4, 5, 6], Got: ${show(result)}`);

  // Leading, trailing and consecutive empty rows.
  result = drain(new Iterator2D([[], [1], [], [], [2], []]));
  check(2, isDeepStrictEqual(result, [1, 2]), `leading/trailing/consecutive empty rows | Expected: [1, 2], Got: ${show(result)}`);

  check(3, drain(new Iterator2D([])).length === 0, "no rows at all");
  check(4, drain(new Iterator2D([[], [], []])).length === 0, "only empty rows");

  // Interleaving hasNext/next, and calling hasNext repeatedly, must not skip elements.
  const it = new Iterator2D([[1], [], [2, 3]]);
  const seen = [];
  seen.push(it.hasNext());
  seen.push(it.hasNext());
  seen.push(it.next());
  seen.push(it.hasNext());
  seen.push(it.next());
  seen.push(it.next());
  seen.push(it.hasNext());
  check(5, isDeepStrictEqual(seen, [true, true, 1, true, 2, 3, false]), `repeated hasNext is idempotent | Got: ${show(seen)}`);

  const single = new Iterator2D([[7]]);
  single.next();
  check(6, throwsError(() => single.next(), NoSuchElementError), "next() when exhausted throws NoSuchElementError");

  // Not flattened / cloned: rows appended to *after* construction, but before the cursor gets there, still
  // show up. A flattening implementation would have snapshotted the data in the constructor.
  const arrays = [[1], [2]];
  const lazy = new Iterator2D(arrays);
  arrays[1].push(3);
  arrays.push([4]);
  result = drain(lazy);
  check(7, isDeepStrictEqual(result, [1, 2, 3, 4]),
    `reads the caller's lists lazily (no flatten/clone) | Expected: [1, 2, 3, 4], Got: ${show(result)}`);

  // Falsy-like elements (0, false, empty string and null) are real elements.
  const falsy = drain(new Iterator2D([[0, null], [false, ""]]));
  check(8, isDeepStrictEqual(falsy, [0, null, false, ""]), `falsy values (0, null, false, "") are returned | Got: ${show(falsy)}`);

  // Extra cases: use through the JS iterator protocol (Java: java.util.Iterator), and a very large input with
  // many empty rows.
  let sum = 0;
  for (const value of new Iterator2D([[1, 2], [], [3]])) {
    sum += value;
  }
  check(9, sum === 6, `works through the JS iterator protocol (for...of) | Sum: ${sum}`);

  const large = [];
  for (let i = 0; i < 100000; i++) {
    large.push(i % 1000 === 999 ? [i] : []);
  }
  const largeResult = drain(new Iterator2D(large));
  check(10, largeResult.length === 100 && largeResult[0] === 999 && largeResult[99] === 99999,
    `100000 rows (mostly empty) are skipped iteratively | Got size: ${largeResult.length}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
