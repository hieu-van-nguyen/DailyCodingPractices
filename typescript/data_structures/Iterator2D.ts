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

export {};

class NoSuchElementError extends Error {}

/** The Java-style iterator shape: hasNext() / next(). */
interface HasNextIterator<T> {
  hasNext(): boolean;
  next(): T;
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
 * next() throws NoSuchElementError (the Python StopIteration) when nothing is left. The class
 * implements HasNextIterator, so it also works in generic iterator code.
 *
 * Time Complexity: O(1) amortized per call (each empty row is skipped once over the iterator's lifetime)
 * Space Complexity: O(1)
 */
class Iterator2D<T> implements HasNextIterator<T> {
  private readonly arrays: ReadonlyArray<ReadonlyArray<T>>;
  private row = 0;
  private col = 0;

  constructor(arrays: ReadonlyArray<ReadonlyArray<T>>) {
    this.arrays = arrays;
  }

  private advance(): void {
    while (this.row < this.arrays.length && this.col >= this.arrays[this.row].length) {
      this.row++;
      this.col = 0;
    }
  }

  hasNext(): boolean {
    this.advance();
    return this.row < this.arrays.length;
  }

  next(): T {
    if (!this.hasNext()) {
      throw new NoSuchElementError("no more elements");
    }
    const value = this.arrays[this.row][this.col];
    this.col++;
    return value;
  }
}

/** Collects everything the iterator still holds, in order. */
function drain<T>(iterator: HasNextIterator<T>): T[] {
  const values: T[] = [];
  while (iterator.hasNext()) {
    values.push(iterator.next());
  }
  return values;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString() style: [1, 2, null]. */
function fmt(values: ReadonlyArray<unknown>): string {
  return `[${values.map((v) => String(v)).join(", ")}]`;
}

function sameList(a: ReadonlyArray<unknown>, b: ReadonlyArray<unknown>): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) {
      return false;
    }
  }
  return true;
}

function main(): void {
  let result: number[] = drain(new Iterator2D<number>([[1, 2], [3], [], [4, 5, 6]]));
  check(1, sameList(result, [1, 2, 3, 4, 5, 6]), `prompt example | Expected: [1, 2, 3, 4, 5, 6], Got: ${fmt(result)}`);

  // Leading, trailing and consecutive empty rows.
  result = drain(new Iterator2D<number>([[], [1], [], [], [2], []]));
  check(2, sameList(result, [1, 2]), `leading/trailing/consecutive empty rows | Expected: [1, 2], Got: ${fmt(result)}`);

  check(3, drain(new Iterator2D<number>([])).length === 0, "no rows at all");
  check(4, drain(new Iterator2D<number>([[], [], []])).length === 0, "only empty rows");

  // Interleaving hasNext/next, and calling hasNext repeatedly, must not skip elements.
  const it = new Iterator2D<number>([[1], [], [2, 3]]);
  const seen: unknown[] = [];
  seen.push(it.hasNext());
  seen.push(it.hasNext());
  seen.push(it.next());
  seen.push(it.hasNext());
  seen.push(it.next());
  seen.push(it.next());
  seen.push(it.hasNext());
  check(5, sameList(seen, [true, true, 1, true, 2, 3, false]), `repeated hasNext is idempotent | Got: ${fmt(seen)}`);

  const single = new Iterator2D<number>([[7]]);
  single.next();
  try {
    single.next();
    check(6, false, "next() when exhausted | Expected: NoSuchElementException, Got: no exception");
  } catch (e: unknown) {
    check(6, e instanceof NoSuchElementError, "next() when exhausted throws NoSuchElementException");
  }

  // Not flattened / cloned: rows appended to *after* construction, but before the cursor gets there, still
  // show up. A flattening implementation would have snapshotted the data in the constructor.
  const arrays: number[][] = [];
  arrays.push([1]);
  arrays.push([2]);
  const lazy = new Iterator2D<number>(arrays);
  arrays[1].push(3);
  arrays.push([4]);
  result = drain(lazy);
  check(7, sameList(result, [1, 2, 3, 4]),
    `reads the caller's lists lazily (no flatten/clone) | Expected: [1, 2, 3, 4], Got: ${fmt(result)}`);

  // Falsy-like elements (0, false, empty string and null) are real elements.
  const falsy: unknown[] = drain(new Iterator2D<unknown>([[0, null], [false, ""]]));
  check(8, sameList(falsy, [0, null, false, ""]), `falsy values (0, null, false, "") are returned | Got: ${fmt(falsy)}`);

  // Extra Java cases: use as a plain Java-style iterator, and a very large input with many empty rows.
  const asIterator: HasNextIterator<number> = new Iterator2D<number>([[1, 2], [], [3]]);
  let sum = 0;
  while (asIterator.hasNext()) {
    sum += asIterator.next();
  }
  check(9, sum === 6, `works through the java.util.Iterator interface | Sum: ${sum}`);

  const large: number[][] = [];
  for (let i = 0; i < 100_000; i++) {
    large.push(i % 1000 === 999 ? [i] : []);
  }
  const largeResult = drain(new Iterator2D<number>(large));
  check(10, largeResult.length === 100 && largeResult[0] === 999 && largeResult[99] === 99_999,
    `100000 rows (mostly empty) are skipped iteratively | Got size: ${largeResult.length}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
