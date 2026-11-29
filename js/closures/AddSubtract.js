/*
 * This problem was asked by Squarespace.
 *
 * Write a function, addSubtract, which alternately adds and subtracts curried arguments. Here are some sample operations:
 *
 * addSubtract(7) -> 7
 *
 * addSubtract(1)(2)(3) -> 1 + 2 - 3 -> 0
 *
 * addSubtract(-5)(10)(3)(9) -> -5 + 10 - 3 + 9 -> 11
 *
 * (Plain JavaScript numbers are not callable, so the curried calls are written addSubtract(1).call(2).call(3),
 * and the running total is read with value(). Totals are BigInt so that 64-bit overflow can be detected exactly.)
 */

"use strict";

const LONG_MIN = -(2n ** 63n);
const LONG_MAX = 2n ** 63n - 1n;

/** Converts an integer Number or BigInt argument to a BigInt that fits in a signed 64-bit long. */
function toLong(x) {
  if (typeof x === "number") {
    if (!Number.isInteger(x)) {
      throw new TypeError(`${x} is not an integer`);
    }
    x = BigInt(x);
  } else if (typeof x !== "bigint") {
    throw new TypeError(`${String(x)} is not an integer`);
  }
  if (x < LONG_MIN || x > LONG_MAX) {
    throw new RangeError("long overflow");
  }
  return x;
}

/** Exact long arithmetic: throws RangeError instead of wrapping (Java's Math.addExact / negateExact). */
function exactLong(x) {
  if (x < LONG_MIN || x > LONG_MAX) {
    throw new RangeError("long overflow");
  }
  return x;
}

/**
 * The running total together with the sign of the next operation. Python used a callable int subclass; a
 * JavaScript number cannot be callable, so this small immutable class plays that role: value() is the
 * total and call(number) returns a NEW Running with the number added or subtracted, so curried calls
 * look like addSubtract(1).call(2).call(3). Because each call returns a fresh object and nothing is
 * mutated, a partial result can be reused: f = addSubtract(1); f.call(2) and f.call(5) do not
 * affect each other.
 *
 * Arithmetic overflow (beyond a signed 64-bit long) throws RangeError instead of silently wrapping around.
 */
class Running {
  constructor(total, nextSign) {
    this.total = total;
    this.nextSign = nextSign;
  }

  /** The running total (a BigInt) after the arguments seen so far. */
  value() {
    return this.total;
  }

  /** Adds or subtracts the number (alternating, starting with an addition) and returns the new state. */
  call(number) {
    const n = toLong(number);
    const delta = this.nextSign > 0 ? n : exactLong(-n);
    return new Running(exactLong(this.total + delta), -this.nextSign);
  }

  equals(o) {
    return o instanceof Running && o.total === this.total && o.nextSign === this.nextSign;
  }

  toString() {
    return this.total.toString();
  }
}

/**
 * The first argument starts the total, then the following arguments are alternately added and subtracted,
 * beginning with an addition: the second is added, the third subtracted, the fourth added, and so on (this
 * is how the prompt's examples work out: 1 + 2 - 3 = 0, -5 + 10 - 3 + 9 = 11). A single argument just gives
 * itself. Read the total with value(); continue the chain with call(next).
 *
 * Time Complexity: O(1) per call (O(k) for k arguments)
 * Space Complexity: O(1) per call
 */
function addSubtract(first) {
  return new Running(toLong(first), 1);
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

/** Seeded PRNG (mulberry32) standing in for java.util.Random. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    if (bound === undefined) return this.nextUint32() | 0;
    return Math.floor(this.nextDouble() * bound);
  }

  nextDouble() {
    return this.nextUint32() / 4294967296;
  }

  nextBoolean() {
    return this.nextUint32() >= 0x80000000;
  }
}

function runTests() {
  let result = addSubtract(7);
  check(1, result.value() === 7n, `addSubtract(7) -> 7 | Got: ${result}`);

  result = addSubtract(1).call(2).call(3);
  check(2, result.value() === 0n, `addSubtract(1).call(2).call(3) -> 1 + 2 - 3 -> 0 | Got: ${result}`);

  result = addSubtract(-5).call(10).call(3).call(9);
  check(3, result.value() === 11n, `addSubtract(-5).call(10).call(3).call(9) -> 11 | Got: ${result}`);

  const base = addSubtract(1);
  const two = base.call(2);
  const five = base.call(5);
  check(
    4,
    base.value() === 1n && two.value() === 3n && five.value() === 6n && two.call(10).value() === -7n,
    `partial results are not mutated by later calls (1 + 2 = 3, 1 + 5 = 6, 1 + 2 - 10 = -7) | Got: ${base}, ${two}, ${five}, ${two.call(10)}`,
  );

  const rng = new Random(166);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const numbers = new Array(rng.nextInt(12) + 1);
    for (let i = 0; i < numbers.length; i++) {
      numbers[i] = rng.nextInt(101) - 50;
    }
    let expected = numbers[0];
    for (let i = 1; i < numbers.length; i++) {
      expected += i % 2 === 1 ? numbers[i] : -numbers[i];
    }
    let chain = addSubtract(numbers[0]);
    for (let i = 1; i < numbers.length; i++) {
      chain = chain.call(numbers[i]);
    }
    if (chain.value() !== BigInt(expected)) bad++;
  }
  check(5, bad === 0, `500 seeded random chains (first, then + - + - ...) match a direct sum | Bad: ${bad}`);

  let chain = addSubtract(0);
  let expectedSum = 0;
  for (let i = 1; i <= 2000; i++) {
    chain = chain.call(i);
    expectedSum += i % 2 === 1 ? i : -i; // 0, then +1 -2 +3 -4 ...
  }
  check(
    6,
    chain.value() === BigInt(expectedSum),
    `a chain of 2000 calls (no recursion involved) | Expected: ${expectedSum}, Got: ${chain}`,
  );

  check(
    7,
    addSubtract(1).call(2).call(3).toString() === "0" &&
      addSubtract(4).call(1).value() + 1n === 6n &&
      addSubtract(1).call(2).equals(addSubtract(1).call(2)),
    "the result prints as a plain number, supports arithmetic on value(), and compares by state",
  );

  // Python rejected floats, strings, None and bools with TypeError because its callable int subclass would
  // silently truncate them. Here the nearest meaningful check is that 64-bit overflow is detected rather
  // than silently wrapping (BigInt totals make this exact).
  const LONG_MAX_VALUE = 9223372036854775807n;
  const LONG_MIN_VALUE = -9223372036854775808n;
  let rejected = 0;
  if (throwsError(() => addSubtract(LONG_MAX_VALUE).call(1), RangeError)) rejected++;
  if (throwsError(() => addSubtract(0).call(LONG_MIN_VALUE).call(1).call(LONG_MIN_VALUE), RangeError)) rejected++;
  if (throwsError(() => addSubtract(0).call(1).call(LONG_MIN_VALUE), RangeError)) rejected++;
  check(8, rejected === 3, "overflow throws RangeError instead of silently wrapping around");

  if (failures > 0) process.exitCode = 1;
}

runTests();
