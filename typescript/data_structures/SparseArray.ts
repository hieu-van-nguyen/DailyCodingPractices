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

export {};

class IllegalArgumentError extends Error {}
class IndexOutOfBoundsError extends Error {}

/**
 * Stores only the non-zero entries in a map {index: value}; every other index is implicitly 0. Setting a position
 * to 0 removes its entry, so memory stays proportional to the number of non-zeros. The constructor plays the role
 * of init(arr, size): it copies the first `size` elements of arr (fewer if arr is shorter).
 *
 * Indices outside [0, size) throw IndexOutOfBoundsError, like a real array.
 *
 * Values are held as JS numbers (Java used long); every value in the tests stays far below 2^53.
 *
 * Time Complexity: O(1) average for get/set; O(size) for init (one scan)
 * Space Complexity: O(k), where k is the number of non-zero elements
 */
class SparseArray {
  private readonly length: number;
  private readonly values = new Map<number, number>();

  /** A negative size throws IllegalArgumentError. */
  constructor(arr: ReadonlyArray<number>, size: number) {
    if (size < 0) {
      throw new IllegalArgumentError("size must be non-negative");
    }
    this.length = size;
    const limit = Math.min(arr.length, size);
    for (let i = 0; i < limit; i++) {
      if (arr[i] !== 0) {
        this.values.set(i, arr[i]);
      }
    }
  }

  size(): number {
    return this.length;
  }

  /** Number of entries actually stored (the non-zero elements). */
  storedCount(): number {
    return this.values.size;
  }

  private validate(i: number): void {
    if (i < 0 || i >= this.length) {
      throw new IndexOutOfBoundsError(`index ${i} out of range for size ${this.length}`);
    }
  }

  set(i: number, val: number): void {
    this.validate(i);
    if (val === 0) {
      this.values.delete(i);
    } else {
      this.values.set(i, val);
    }
  }

  get(i: number): number {
    this.validate(i);
    return this.values.get(i) ?? 0;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const arr: number[] = new Array<number>(1000).fill(0);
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
  try {
    sparse.get(1000);
    check(7, false, "get(1000) | Expected: IndexOutOfBoundsException, Got: no exception");
  } catch (e: unknown) {
    check(7, e instanceof IndexOutOfBoundsError, "get(1000) throws IndexOutOfBoundsException");
  }
  try {
    sparse.set(-1, 1);
    check(8, false, "set(-1, 1) | Expected: IndexOutOfBoundsException, Got: no exception");
  } catch (e: unknown) {
    check(8, e instanceof IndexOutOfBoundsError, "set(-1, 1) throws IndexOutOfBoundsException");
  }

  const shorter = new SparseArray([1, 0, 2, 3], 2);
  check(9, shorter.size() === 2 && shorter.get(0) === 1 && shorter.get(1) === 0 && shorter.storedCount() === 1,
    "size smaller than arr truncates");

  const longer = new SparseArray([4], 3);
  let ok = longer.size() === 3 && longer.get(0) === 4 && longer.get(2) === 0;
  try {
    new SparseArray([], -1);
    ok = false;
  } catch (expected: unknown) {
    if (!(expected instanceof IllegalArgumentError)) {
      throw expected;
    }
    // expected
  }
  check(10, ok, "size larger than arr pads with zeros, and a negative size throws IllegalArgumentException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
