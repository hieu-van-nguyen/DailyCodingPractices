/*
 * This problem was asked by Airbnb.
 *
 * You are given an array X of floating-point numbers x1, x2, ... xn. These can
 * be rounded up or down to create a corresponding array Y of integers y1, y2,
 * ... yn.
 *
 * Write an algorithm that finds an appropriate Y array with the following
 * properties:
 *
 * The rounded sums of both arrays should be equal.
 * The absolute pairwise difference between elements is minimized. In other
 * words, |x1- y1| + |x2- y2| + ... + |xn- yn| should be as small as possible.
 * For example, suppose your input is [1.3, 2.3, 4.4]. In this case you cannot
 * do better than [1, 2, 5], which has an absolute difference of |1.3 - 1| +
 * |2.3 - 2| + |4.4 - 5| = 1
 */

"use strict";

function bigGcd(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

/** Converts a BigInt to a Number, throwing RangeError if it is not a safe integer (Java: longValueExact). */
function longValueExact(value) {
  const n = Number(value);
  if (!Number.isSafeInteger(n)) {
    throw new RangeError("value does not fit in a safe integer");
  }
  return n;
}

/**
 * Exact rational number (BigInt numerator / positive denominator, always in lowest terms). It plays the
 * role of Python's fractions.Fraction: all arithmetic in this file is exact, so binary floating
 * point never causes rounding surprises. A double is converted exactly via `Fraction.ofDouble`
 * (its exact binary expansion), and test fixtures such as 1/3 can be built directly with `Fraction.of`.
 */
class Fraction {
  constructor(numerator, denominator) {
    let n = numerator;
    let d = denominator;
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = bigGcd(n, d);
    if (g !== 0n && g !== 1n) {
      n /= g;
      d /= g;
    }
    this.num = n;
    this.den = d;
  }

  /** Builds numerator / denominator from integers (Numbers); a zero denominator throws RangeError. */
  static of(numerator, denominator) {
    if (denominator === 0) {
      throw new RangeError("zero denominator");
    }
    return new Fraction(BigInt(numerator), BigInt(denominator));
  }

  /** Exact value of a double; NaN and infinities throw RangeError. */
  static ofDouble(value) {
    if (!Number.isFinite(value)) {
      throw new RangeError("values must be finite numbers");
    }
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, value);
    const bits = view.getBigUint64(0);
    const negative = (bits >> 63n) === 1n;
    const exponentBits = Number((bits >> 52n) & 0x7ffn);
    const fraction = bits & ((1n << 52n) - 1n);
    let mantissa;
    let exponent;
    if (exponentBits === 0) {
      mantissa = fraction; // subnormal
      exponent = -1074;
    } else {
      mantissa = fraction | (1n << 52n);
      exponent = exponentBits - 1075;
    }
    if (negative) {
      mantissa = -mantissa;
    }
    if (exponent >= 0) {
      return new Fraction(mantissa << BigInt(exponent), 1n);
    }
    return new Fraction(mantissa, 1n << BigInt(-exponent));
  }

  plus(other) {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  minus(other) {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  abs() {
    return new Fraction(this.num < 0n ? -this.num : this.num, this.den);
  }

  isInteger() {
    return this.den === 1n;
  }

  /** Largest integer (BigInt) not greater than this value. */
  floor() {
    const mod = ((this.num % this.den) + this.den) % this.den;
    return (this.num - mod) / this.den;
  }

  /** Smallest integer (BigInt) not less than this value. */
  ceil() {
    return -new Fraction(-this.num, this.den).floor();
  }

  compareTo(other) {
    const left = this.num * other.den;
    const right = other.num * this.den;
    return left < right ? -1 : left > right ? 1 : 0;
  }

  equals(other) {
    return other instanceof Fraction && this.num === other.num && this.den === other.den;
  }

  doubleValue() {
    const scale = 10n ** 40n;
    return Number((this.num * scale) / this.den) / 1e40;
  }

  toString() {
    return this.isInteger() ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

Fraction.ZERO = new Fraction(0n, 1n);
Fraction.HALF = new Fraction(1n, 2n);

function toFractions(values) {
  return values.map((v) => (v instanceof Fraction ? v : Fraction.ofDouble(v)));
}

/**
 * Each x is rounded either down to floor(x) or up to ceil(x). The target is sum(Y) = round(sum(X)), halves
 * rounding up (the usual rounding; Math.rint would send halves to the even neighbour).
 * 1. Start with every element rounded DOWN: sum(floors) is at most the target.
 * 2. The shortfall d = target - sum(floors) says how many elements must go UP instead (d is at most the
 *    number of non-integers, because the fractional parts add to less than that count).
 * 3. Rounding x up instead of down changes the error from frac to 1 - frac, a change of (1 - 2 * frac),
 *    which is smallest for the LARGEST fractional parts. So round up the d elements with the biggest
 *    fractional parts. Exchanging any chosen element for an unchosen one with a smaller fraction never lowers
 *    the total error, so this is optimal.
 * All arithmetic is done with exact Fractions built from the exact value of each double, so there are no
 * rounding surprises from binary floating point. Ties between equal fractions are broken by position
 * (earlier first).
 *
 * Accepts an array of Numbers (doubles) and/or Fraction objects (e.g. 1/3, which no double can hold).
 * Returns the array Y of integers (Numbers). The input must be finite numbers (RangeError otherwise) small
 * enough that their floors are safe integers (RangeError otherwise).
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function roundPreservingSum(values) {
  const exact = toFractions(values);
  const n = exact.length;
  const floors = new Array(n).fill(0);
  const fractionalParts = new Array(n);
  let sum = Fraction.ZERO;
  let floorSum = 0n;
  for (let i = 0; i < n; i++) {
    const floor = exact[i].floor();
    floors[i] = longValueExact(floor);
    fractionalParts[i] = exact[i].minus(Fraction.of(floors[i], 1));
    sum = sum.plus(exact[i]);
    floorSum += floor;
  }
  const target = sum.plus(Fraction.HALF).floor();
  const extra = Math.min(n, longValueExact(target - floorSum));

  const order = Array.from({ length: n }, (_, i) => i);
  order.sort((a, b) => {
    const byFraction = fractionalParts[b].compareTo(fractionalParts[a]); // largest fractional part first
    return byFraction !== 0 ? byFraction : a - b; // then earlier position first
  });

  const result = floors.slice();
  for (let j = 0; j < extra; j++) {
    const i = order[j];
    if (!exact[i].isInteger()) {
      result[i]++;
    }
  }
  return result;
}

/** Sum of |x - y| over all positions, computed exactly. Accepts Numbers and/or Fractions. */
function totalError(values, rounded) {
  const exact = toFractions(values);
  let total = Fraction.ZERO;
  for (let i = 0; i < exact.length; i++) {
    total = total.plus(exact[i].minus(Fraction.of(rounded[i], 1)).abs());
  }
  return total;
}

/**
 * Independent oracle: try every floor/ceil choice for every element, keep the choices whose sum equals the
 * rounded sum, and return the smallest total error.
 */
function bestByBruteForce(values) {
  const exact = toFractions(values);
  let sum = Fraction.ZERO;
  for (const v of exact) {
    sum = sum.plus(v);
  }
  const target = sum.plus(Fraction.HALF).floor();
  return bestFrom(exact, 0, 0n, Fraction.ZERO, target);
}

function bestFrom(values, index, sumSoFar, errorSoFar, target) {
  if (index === values.length) {
    return sumSoFar === target ? errorSoFar : null;
  }
  const x = values[index];
  const down = x.floor();
  const up = x.ceil();
  let best = bestFrom(values, index + 1, sumSoFar + down,
    errorSoFar.plus(x.minus(fromInteger(down)).abs()), target);
  const other = bestFrom(values, index + 1, sumSoFar + up,
    errorSoFar.plus(x.minus(fromInteger(up)).abs()), target);
  if (best === null || (other !== null && other.compareTo(best) < 0)) {
    best = other;
  }
  return best;
}

function fromInteger(value) {
  return Fraction.of(longValueExact(value), 1);
}

// --- Test Suite ---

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

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/** Mimics Java's Arrays.toString for ints and doubles (doubles always show a decimal point). */
function toStr(a, isDouble = false) {
  return `[${a.map((x) => (isDouble && Number.isInteger(x) ? x.toFixed(1) : String(x))).join(", ")}]`;
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const prompt = [1.3, 2.3, 4.4];
  const promptResult = roundPreservingSum(prompt);
  const promptError = totalError(prompt, promptResult).doubleValue();
  check(1, arraysEqual(promptResult, [1, 2, 5]) && Math.abs(promptError - 1.2) < 1e-9,
    `prompt example: [1, 2, 5], total error 1.2 (the prompt says 1) | Got: ${toStr(promptResult)}, error ${promptError.toFixed(4)}`);

  const inputs = [
    [],
    [2.0, 3.0],
    [0.5, 0.5], // sum 1: one of the two halves goes up (earlier first)
    [1.4, 1.4], // sum 2.8 rounds to 3, so one element goes up
    [-1.5, -1.5],
    [0.2, 0.2, 0.2],
    [0.6, 0.6, 0.6],
    [2.5],
  ];
  const expecteds = [
    [], [2, 3], [1, 0], [2, 1], [-1, -2], [1, 0, 0], [1, 1, 0], [3],
  ];
  let number = 1;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = roundPreservingSum(inputs[i]);
    check(number, arraysEqual(result, expecteds[i]),
      `${toStr(inputs[i], true)} | Expected: ${toStr(expecteds[i])}, Got: ${toStr(result)}`);
  }

  // The Python test draws exact fractions such as 7/3; no double holds those, so Fraction objects are used.
  number++;
  const rng = new SeededRandom(159);
  const denominators = [1, 2, 3, 4, 10];
  let bad = 0;
  let nontrivial = 0;
  for (let round = 0; round < 1500; round++) {
    const values = new Array(rng.nextInt(9)).fill(null);
    for (let i = 0; i < values.length; i++) {
      const numerator = rng.nextInt(121) - 60;
      values[i] = Fraction.of(numerator, denominators[rng.nextInt(denominators.length)]);
    }
    const result = roundPreservingSum(values);
    let sum = Fraction.ZERO;
    for (const v of values) {
      sum = sum.plus(v);
    }
    const target = sum.plus(Fraction.HALF).floor();
    let resultSum = 0;
    let differsFromFloors = false;
    let withinFloorOrCeil = true;
    for (let i = 0; i < values.length; i++) {
      resultSum += result[i];
      differsFromFloors = differsFromFloors || result[i] !== Number(values[i].floor());
      withinFloorOrCeil = withinFloorOrCeil
        && (result[i] === Number(values[i].floor()) || result[i] === Number(values[i].ceil()));
    }
    if (differsFromFloors) {
      nontrivial++;
    }
    const expectedError = values.length > 0 ? bestByBruteForce(values) : Fraction.ZERO;
    if (BigInt(resultSum) !== target || !totalError(values, result).equals(expectedError) || !withinFloorOrCeil) {
      bad++;
    }
  }
  const ok = bad === 0 && nontrivial > 300;
  check(number, ok, `1500 seeded random arrays (exact fractions): the sum matches the rounded sum, every element goes to its floor or ceiling, and the total error equals the exhaustive minimum (${nontrivial} needed round-ups) | Bad: ${bad}`);

  number++;
  const big = new Array(50000).fill(0);
  for (let i = 0; i < big.length; i++) {
    big[i] = ((0.37 * i) % 1) + (i % 7);
  }
  const rounded = roundPreservingSum(big);
  let exactSum = Fraction.ZERO;
  for (const v of big) {
    exactSum = exactSum.plus(Fraction.ofDouble(v));
  }
  let roundedSum = 0;
  for (const y of rounded) {
    roundedSum += y;
  }
  check(number, BigInt(roundedSum) === exactSum.plus(Fraction.HALF).floor(),
    "50000 floats: the rounded sum is preserved");

  if (failures > 0) process.exitCode = 1;
}

runTests();
