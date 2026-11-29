/*
 * This problem was asked by Netflix.
 *
 * Given a sorted list of integers of length N, determine if an element x is
 * in the list without performing any multiplication, division, or bit-shift
 * operations.
 *
 * Do this in O(log N) time
 */

export {};

/**
 * Fibonacci search: like binary search, but the probe positions come from Fibonacci numbers, so the interval
 * is split in a golden-ratio proportion using ONLY addition and subtraction (a binary search needs a division
 * or a shift to find the middle).
 *
 * Let F(k) be the smallest Fibonacci number >= N. Keep three consecutive ones (fibM = F(k), fib1 = F(k-1),
 * fib2 = F(k-2)) and `offset`, the last index known to be smaller than x. Probe index offset + fib2:
 * - value < x: the target lies in the part after the probe, which has F(k-1) slots: step the Fibonacci
 *   window down by one, offset = probe;
 * - value > x: the target lies before the probe, in F(k-2) slots: step the window down by two;
 * - equal: found.
 *
 * The window shrinks by a Fibonacci step every probe, so there are at most about log_phi(N) = 1.44 log2(N)
 * probes. Probes past the end are clamped to the last index. One element may remain unchecked at the end
 * (offset + 1), so it is tested separately.
 *
 * Returns an index holding x, or -1 if x is absent (with duplicates it may be any of them). Uses only +
 * and - on integers.
 *
 * Two forms (as in Java): `fibonacciSearch(sortedList, x)` over an array, and
 * `fibonacciSearch(length, at, x)` over a read-only view where `at` returns the element at an index in
 * [0, length); it lets the tests count how many elements are read.
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1)
 */
function fibonacciSearch(sortedList: number[], x: number): number;
function fibonacciSearch(length: number, at: (index: number) => number, x: number): number;
function fibonacciSearch(a: number[] | number, b: number | ((index: number) => number), c?: number): number {
  if (typeof a === "number") {
    return fibonacciSearchView(a, b as (index: number) => number, c as number);
  }
  const sortedList = a;
  return fibonacciSearchView(sortedList.length, (i) => sortedList[i], b as number);
}

// Java tracked the Fibonacci window in longs; JS numbers are exact here (values stay far below 2^53).
function fibonacciSearchView(length: number, at: (index: number) => number, x: number): number {
  const n = length;
  if (n === 0) {
    return -1;
  }

  let fib2 = 0;
  let fib1 = 1;
  let fibM = fib2 + fib1;
  while (fibM < n) {
    fib2 = fib1;
    fib1 = fibM;
    fibM = fib2 + fib1;
  }

  let offset = -1;
  while (fibM > 1) {
    const probe = Math.min(offset + fib2, n - 1);
    const value = at(probe);
    if (value < x) {
      fibM = fib1;
      fib1 = fib2;
      fib2 = fibM - fib1;
      offset = probe;
    } else if (value > x) {
      fibM = fib2;
      fib1 = fib1 - fib2;
      fib2 = fibM - fib1;
    } else {
      return probe;
    }
  }

  if (fib1 !== 0 && offset + 1 < n && at(offset + 1) === x) {
    return offset + 1;
  }
  return -1;
}

/**
 * The yes/no answer the prompt asks for, over an array or over a read-only view
 * (`contains(length, at, x)`, see fibonacciSearch).
 */
function contains(sortedList: number[], x: number): boolean;
function contains(length: number, at: (index: number) => number, x: number): boolean;
function contains(a: number[] | number, b: number | ((index: number) => number), c?: number): boolean {
  if (typeof a === "number") {
    return fibonacciSearchView(a, b as (index: number) => number, c as number) !== -1;
  }
  return fibonacciSearch(a, b as number) !== -1;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (the stream differs from java.util.Random). Returns values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java Arrays.toString style: [1, 2, 3]. */
function fmt(list: number[]): string {
  return `[${list.join(", ")}]`;
}

function linearContains(values: number[], x: number): boolean {
  for (const v of values) {
    if (v === x) {
      return true;
    }
  }
  return false;
}

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

function main(): void {
  const data = [2, 3, 5, 8, 13, 21, 34, 55, 89];
  check(1, contains(data, 21), "present element | Expected: true");
  check(2, !contains(data, 22), "absent element | Expected: false");
  check(3, !contains([], 5), "empty list");
  check(4, contains([7], 7) && !contains([7], 8), "single element");
  check(
    5,
    contains(data, 2) && contains(data, 89) && !contains(data, 1) && !contains(data, 90),
    "both ends and values outside the range",
  );

  let ok = true;
  for (const v of data) {
    const index = fibonacciSearch(data, v);
    ok = ok && index >= 0 && data[index] === v;
  }
  check(6, ok, "the returned index really holds the value");

  const rng = mulberry32(98);
  let badCount = 0;
  let firstBad = "none";
  for (let size = 0; size < 60; size++) {
    for (let rep = 0; rep < 8; rep++) {
      const values: number[] = [];
      for (let i = 0; i < size; i++) {
        values.push(nextInt(rng, 2 * size + 1)); // duplicates allowed
      }
      values.sort((p, q) => p - q);
      for (let x = -2; x < 2 * size + 3; x++) {
        const index = fibonacciSearch(values, x);
        if ((index !== -1) !== linearContains(values, x) || (index !== -1 && values[index] !== x)) {
          if (badCount === 0) {
            firstBad = `${fmt(values)} x=${x} index=${index}`;
          }
          badCount++;
        }
      }
    }
  }
  check(
    7,
    badCount === 0,
    "every size 0..59, random lists with duplicates, every query value: agrees with a " +
      `linear scan | Bad: ${badCount} (first: ${firstBad})`,
  );

  const n = 100_000;
  const big: number[] = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    big[i] = 3 * i;
  }
  const bitLength = 32 - Math.clz32(n);
  const limit = 2 * bitLength + 4;
  let worst = 0;
  let wrong = 0;
  const fixedQueries = [0, 3, 3 * (n - 1), 1, 3 * n, -5, 3 * Math.trunc(n / 2), 99_999, 150_000, 149_997];
  const queries: number[] = [...fixedQueries];
  while (queries.length < 310) {
    queries.push(-5 + nextInt(rng, 3 * n + 10));
  }
  for (const x of queries) {
    let reads = 0;
    const found = contains(
      n,
      (index) => {
        if (index < 0 || index >= n) {
          throw new RangeError(`probe ${index} outside the list`);
        }
        reads++;
        return big[index];
      },
      x,
    );
    worst = Math.max(worst, reads);
    if (found !== (x % 3 === 0 && 0 <= x && x < 3 * n)) {
      wrong++;
    }
  }
  check(
    8,
    wrong === 0 && worst <= limit,
    `N = ${n}: correct answers and at most ${worst} reads (limit ${limit}, log2 N = ${bitLength}) | Wrong: ${wrong}`,
  );

  // The Python test 9 inspects the function's AST for forbidden operators; Java has no equivalent in a
  // single-file program, so the nearest meaningful checks follow: the search stays correct for extreme
  // int values (the Fibonacci window is tracked in longs, so nothing overflows) and for duplicate runs.
  const extreme = [INT_MIN, -5, 0, 7, INT_MAX - 1, INT_MAX];
  let extremeOk = true;
  for (const v of extreme) {
    const index = fibonacciSearch(extreme, v);
    extremeOk = extremeOk && index >= 0 && extreme[index] === v;
  }
  extremeOk =
    extremeOk && !contains(extreme, 1) && !contains(extreme, INT_MIN + 1) && !contains(extreme, INT_MAX - 2);
  check(9, extremeOk, "extreme int values (MIN_VALUE / MAX_VALUE) are found and near misses are not");

  const runs = [1, 1, 1, 4, 4, 4, 4, 9, 9];
  let runsOk = true;
  for (const v of [1, 4, 9]) {
    const index = fibonacciSearch(runs, v);
    runsOk = runsOk && index >= 0 && runs[index] === v;
  }
  runsOk = runsOk && !contains(runs, 0) && !contains(runs, 5) && !contains(runs, 10);
  check(10, runsOk, "duplicate runs: any index holding the value is returned, absent values are rejected");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
