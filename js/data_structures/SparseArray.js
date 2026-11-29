/*
 * This problem was asked by Facebook.
 *
 * You have a large array with most of the elements as zero.
 *
 * Use a more space-efficient data structure, SparseArray, that implements
 * the same interface:
 *
 * - init(arr, size): initialize with the original large array and size.
 * - set(i, val): updates index at i with val.
 * - get(i): gets the value at index i
 */

"use strict";

/**
 * Stores only the non-zero entries in a Map {index: value}; every other index is implicitly 0. Setting a position
 * to 0 removes its entry, so memory stays proportional to the number of non-zeros. The constructor plays the role
 * of init(arr, size): it copies the first `size` elements of arr (fewer if arr is shorter).
 *
 * Indices outside [0, size) (or non-integer indices) throw RangeError, like a bounds-checked array. A negative
 * size throws RangeError.
 *
 * Time Complexity: O(1) average for get/set; O(size) for init (one scan)
 * Space Complexity: O(k), where k is the number of non-zero elements
 */
class SparseArray {
  #size;
  #values = new Map();

  constructor(arr, size) {
    if (!Number.isInteger(size) || size < 0) {
      throw new RangeError("size must be non-negative");
    }
    this.#size = size;
    const limit = Math.min(arr.length, size);
    for (let i = 0; i < limit; i++) {
      if (arr[i] !== 0) {
        this.#values.set(i, arr[i]);
      }
    }
  }

  size() {
    return this.#size;
  }

  /** Number of entries actually stored (the non-zero elements). */
  storedCount() {
    return this.#values.size;
  }

  #checkIndex(i) {
    if (!Number.isInteger(i) || i < 0 || i >= this.#size) {
      throw new RangeError(`index ${i} out of range for size ${this.#size}`);
    }
  }

  set(i, val) {
    this.#checkIndex(i);
    if (val === 0) {
      this.#values.delete(i);
    } else {
      this.#values.set(i, val);
    }
  }

  get(i) {
    this.#checkIndex(i);
    return this.#values.has(i) ? this.#values.get(i) : 0;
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

function runTests() {
  const arr = new Array(1000).fill(0);
  arr[3] = 7;
  arr[500] = -2;
  arr[999] = 9;
  const sparse = new SparseArray(arr, 1000);

  check(1, sparse.get(3) === 7 && sparse.get(500) === -2 && sparse.get(999) === 9, "non-zero values read back");
  check(2, sparse.get(0) === 0 && sparse.get(998) === 0, "untouched indices are 0");
  check(3, sparse.storedCount() === 3, `only 3 entries stored for 1000 slots | Got: ${sparse.storedCount()}`);

  sparse.set(10, 5);
  check(4, sparse.get(10) === 5 && sparse.storedCount() === 4, "set a new non-zero value");

  sparse.set(3, 0);
  check(5, sparse.get(3) === 0 && sparse.storedCount() === 3, "setting 0 frees the entry");

  sparse.set(500, 11);
  check(6, sparse.get(500) === 11, "overwrite existing value");

  // The Python test numbers both out-of-range checks 7; here they are numbered consecutively.
  check(7, throwsError(() => sparse.get(1000), RangeError), "get(1000) throws RangeError");
  check(8, throwsError(() => sparse.set(-1, 1), RangeError), "set(-1, 1) throws RangeError");

  const shorter = new SparseArray([1, 0, 2, 3], 2);
  check(9, shorter.size() === 2 && shorter.get(0) === 1 && shorter.get(1) === 0 && shorter.storedCount() === 1,
    "size smaller than arr truncates");

  const longer = new SparseArray([4], 3);
  let ok = longer.size() === 3 && longer.get(0) === 4 && longer.get(2) === 0;
  if (!throwsError(() => new SparseArray([], -1), RangeError)) ok = false;
  check(10, ok, "size larger than arr pads with zeros, and a negative size throws RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
