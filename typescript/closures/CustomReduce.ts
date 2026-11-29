/*
 * This problem was asked by Stripe.
 *
 * reduce (also known as fold) is a function that takes in an array, a
 * combining function, and an initial value and builds up a result by calling
 * the combining function on each element of the array, left to right. For
 * example, we can write sum() in terms of reduce:
 *
 * function add(a: number, b: number): number {
 *     return a + b;
 * }
 *
 * function sum(lst: number[]): number {
 *     return reduce(lst, add, 0);
 * }
 *
 * This should call add on the initial value with the first element of the
 * array, and then the result of that with the second element of the array,
 * and so on until we reach the end, when we return the sum of the array.
 *
 * Implement your own version of reduce
 */

export {};

/**
 * Folds `items` from left to right: result = combine(result, item) for each item, starting from
 * `initial`. The argument order is the prompt's: (array, combining function, initial value). The
 * initial value may be null (it is a perfectly good starting value), because "no initial value" is the
 * separate two-argument overload.
 *
 * `items` may be any Iterable, including a one-shot one; it is read exactly once.
 *
 * Time Complexity: O(n) calls to combine
 * Space Complexity: O(1) besides the result
 */
function reduceWithInitial<T, R>(items: Iterable<T>, combine: (acc: R, item: T) => R, initial: R): R {
  let result = initial;
  for (const item of items) {
    result = combine(result, item);
  }
  return result;
}

/**
 * Version without an initial value: the first item is the starting value and the fold begins with the
 * second (so a single-item input returns that item, untouched, and `combine` is never called). An
 * empty input has nothing to return and throws NoSuchElementError (Python raised TypeError, as
 * functools.reduce does).
 *
 * Time Complexity: O(n) calls to combine
 * Space Complexity: O(1) besides the result
 */
function reduceNoInitial<T>(items: Iterable<T>, combine: (acc: T, item: T) => T): T {
  const iterator = items[Symbol.iterator]();
  let step = iterator.next();
  if (step.done) {
    throw new NoSuchElementError("reduce() of empty iterable with no initial value");
  }
  let result: T = step.value;
  step = iterator.next();
  while (!step.done) {
    result = combine(result, step.value);
    step = iterator.next();
  }
  return result;
}

class NoSuchElementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NoSuchElementError";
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

function add(a: number, b: number): number {
  return a + b;
}

function total(lst: number[]): number {
  return reduceWithInitial(lst, add, 0);
}

function sameList(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
}

function fmt(list: readonly unknown[]): string {
  return `[${list.join(", ")}]`;
}

/** mulberry32 seeded PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An Iterable that can be traversed only once, like a Python generator. */
function oneShotOf(...values: number[]): Iterable<number> {
  const iterator = values[Symbol.iterator]();
  return { [Symbol.iterator]: () => iterator };
}

function main(): void {
  check(1, total([1, 2, 3, 4]) === 10 && total([]) === 0,
    "the prompt's sum() in terms of reduce, including the empty list");

  const calls: string[] = [];
  reduceWithInitial([1, 2, 3], (a: number, b: number) => {
    calls.push(`(${a}, ${b})`);
    return a + b;
  }, 100);
  check(2, sameList(calls, ["(100, 1)", "(101, 2)", "(103, 3)"]),
    `combine is called on the running result and each element, left to right | Got: ${fmt(calls)}`);

  check(3, reduceNoInitial([1, 2, 3, 4], (a, b) => a * b) === 24 && reduceNoInitial([7], add) === 7,
    "no initial value: the first element starts the fold, and a single element is returned as is");

  try {
    reduceNoInitial<number>([], add);
    check(4, false, "empty with no initial | Expected: NoSuchElementException");
  } catch (e: unknown) {
    if (e instanceof NoSuchElementError) {
      check(4, true, "an empty input with no initial value raises NoSuchElementException");
    } else {
      check(4, false, "empty with no initial | Expected: NoSuchElementException");
    }
  }

  check(5, "start" === reduceWithInitial<string, string>([], (a, b) => a + b, "start"),
    "an empty input returns the initial value");

  const concatenated = reduceWithInitial([[1], [2], [3]], (acc: number[], x: number[]) => {
    const joined = [...acc];
    joined.push(...x);
    return joined;
  }, [] as number[]);
  check(6, "abc" === reduceWithInitial(["a", "b", "c"], (a: string, b: string) => a + b, "")
      && sameList(concatenated, [1, 2, 3]),
    "works for strings and lists, in order (concatenation is not commutative)");

  const squares = reduceWithInitial([1, 2, 3], (acc: number[], x: number) => {
    const next = [...acc];
    next.push(x * x);
    return next;
  }, [] as number[]);
  check(7, sameList(squares, [1, 4, 9])
      && reduceWithInitial([3, 1, 2], (a: number, b: number) => Math.max(a, b), 0) === 3,
    "an accumulator of a different type than the elements (build a list of squares)");

  const noneStart: number | null = null;
  const sumFromNone = reduceWithInitial([1, 2], (acc: number | null, x: number) => (acc === null ? 0 : acc) + x, noneStart);
  check(8, sumFromNone === 3, "null is a valid initial value (it is not confused with 'no initial value')");

  const oneShot = oneShotOf(1, 2, 3, 4);
  const range5 = Array.from({ length: 5 }, (_, i) => i);
  check(9, reduceWithInitial(oneShot, add, 0) === 10
      && reduceNoInitial(range5, add) === 10
      && reduceWithInitial(new Set([5, 6]), add, 0) === 11,
    "one-shot iterables, ranges and sets work (read once)");

  const rand = mulberry32(149);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const values: number[] = [];
    const size = nextInt(13);
    for (let i = 0; i < size; i++) {
      values.push(nextInt(101) - 50);
    }
    const initial = nextInt(11) - 5;
    // not associative: order matters; the oracle is a plain left-to-right loop
    let oracleWithInitial = initial;
    for (const v of values) {
      oracleWithInitial = oracleWithInitial - v;
    }
    let mismatch = reduceWithInitial(values, (a: number, b: number) => a - b, initial) !== oracleWithInitial;
    if (values.length > 0) {
      let oracleNoInitial = values[0];
      for (let i = 1; i < values.length; i++) {
        oracleNoInitial = oracleNoInitial - values[i];
      }
      mismatch = mismatch || reduceNoInitial(values, (a, b) => a - b) !== oracleNoInitial;
    }
    if (mismatch) {
      bad++;
    }
  }
  check(10, bad === 0, "1000 seeded random lists agree with a plain loop using subtraction "
    + `(which exposes any ordering mistake) | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
