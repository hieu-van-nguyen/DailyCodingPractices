/*
 * This problem was asked by Stripe.
 *
 * reduce (also known as fold) is a function that takes in an array, a
 * combining function, and an initial value and builds up a result by calling
 * the combining function on each element of the array, left to right. For
 * example, we can write sum() in terms of reduce:
 *
 * function add(a, b) {
 *     return a + b;
 * }
 *
 * function sum(lst) {
 *     return reduce(lst, add, 0);
 * }
 *
 * This should call add on the initial value with the first element of the
 * array, and then the result of that with the second element of the array,
 * and so on until we reach the end, when we return the sum of the array.
 *
 * Implement your own version of reduce
 */

"use strict";

/** Raised by reduce() on an empty input with no initial value (Java: NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/**
 * Folds `items` from left to right: result = combine(result, item) for each item, starting from `initial`. The
 * argument order is the prompt's: (array, combining function, initial value). The initial value may be null
 * (it is a perfectly good starting value): "no initial value" is detected by the argument count (two
 * arguments), not by the value, like the separate two-argument overload in Java.
 *
 * `items` may be any iterable, including a one-shot one; it is read exactly once.
 *
 * Without an initial value the first item is the starting value and the fold begins with the second (so a
 * single-item input returns that item, untouched, and `combine` is never called). An empty input has nothing
 * to return and throws NoSuchElementError (Python raised TypeError, as functools.reduce does).
 *
 * Time Complexity: O(n) calls to combine
 * Space Complexity: O(1) besides the result
 */
function reduce(items, combine, initial) {
  if (arguments.length >= 3) {
    let result = initial;
    for (const item of items) {
      result = combine(result, item);
    }
    return result;
  }
  const iterator = items[Symbol.iterator]();
  let step = iterator.next();
  if (step.done) {
    throw new NoSuchElementError("reduce() of empty iterable with no initial value");
  }
  let result = step.value;
  step = iterator.next();
  while (!step.done) {
    result = combine(result, step.value);
    step = iterator.next();
  }
  return result;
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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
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

function add(a, b) {
  return a + b;
}

function total(lst) {
  return reduce(lst, add, 0);
}

/** An iterable that can be traversed only once, like a Python generator. */
function oneShotOf(...values) {
  const iterator = values[Symbol.iterator]();
  return { [Symbol.iterator]: () => iterator };
}

function runTests() {
  check(1, total([1, 2, 3, 4]) === 10 && total([]) === 0,
    "the prompt's sum() in terms of reduce, including the empty list");

  const calls = [];
  reduce([1, 2, 3], (a, b) => {
    calls.push(`(${a}, ${b})`);
    return a + b;
  }, 100);
  check(2, arraysEqual(calls, ["(100, 1)", "(101, 2)", "(103, 3)"]),
    `combine is called on the running result and each element, left to right | Got: [${calls.join(", ")}]`);

  check(3, reduce([1, 2, 3, 4], (a, b) => a * b) === 24 && reduce([7], add) === 7,
    "no initial value: the first element starts the fold, and a single element is returned as is");

  check(4, throwsError(() => reduce([], add), NoSuchElementError),
    "an empty input with no initial value raises NoSuchElementError");

  check(5, reduce([], (a, b) => a + b, "start") === "start", "an empty input returns the initial value");

  const concatenated = reduce([[1], [2], [3]], (acc, x) => [...acc, ...x], []);
  check(6, reduce(["a", "b", "c"], (a, b) => a + b, "") === "abc" && arraysEqual(concatenated, [1, 2, 3]),
    "works for strings and lists, in order (concatenation is not commutative)");

  const squares = reduce([1, 2, 3], (acc, x) => [...acc, x * x], []);
  check(7, arraysEqual(squares, [1, 4, 9]) && reduce([3, 1, 2], (a, b) => Math.max(a, b), 0) === 3,
    "an accumulator of a different type than the elements (build a list of squares)");

  const sumFromNone = reduce([1, 2], (acc, x) => (acc === null ? 0 : acc) + x, null);
  check(8, sumFromNone === 3, "null is a valid initial value (it is not confused with 'no initial value')");

  const oneShot = oneShotOf(1, 2, 3, 4);
  check(9, reduce(oneShot, add, 0) === 10
      && reduce(Array.from({ length: 5 }, (_, i) => i), add) === 10
      && reduce(new Set([5, 6]), add, 0) === 11,
    "one-shot iterables, ranges and sets work (read once)");

  const rng = new Random(149);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const values = [];
    const size = rng.nextInt(13);
    for (let i = 0; i < size; i++) {
      values.push(rng.nextInt(101) - 50);
    }
    const initial = rng.nextInt(11) - 5;
    // not associative: order matters; the oracle is a plain left-to-right loop
    let oracleWithInitial = initial;
    for (const v of values) {
      oracleWithInitial = oracleWithInitial - v;
    }
    let mismatch = reduce(values, (a, b) => a - b, initial) !== oracleWithInitial;
    if (values.length > 0) {
      let oracleNoInitial = values[0];
      for (let i = 1; i < values.length; i++) {
        oracleNoInitial = oracleNoInitial - values[i];
      }
      mismatch = mismatch || reduce(values, (a, b) => a - b) !== oracleNoInitial;
    }
    if (mismatch) bad++;
  }
  check(10, bad === 0, "1000 seeded random lists agree with a plain loop using subtraction "
    + `(which exposes any ordering mistake) | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
