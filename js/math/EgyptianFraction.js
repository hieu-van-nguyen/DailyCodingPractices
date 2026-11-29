/*
 * This problem was asked by Palantir.
 *
 * The ancient Egyptians used to express fractions as a sum of several terms
 * where each numerator is one. For example, 4 / 13 can be represented as
 * 1 / 4 + 1 / 18 + 1 / 468.
 *
 * Create an algorithm to turn an ordinary fraction a / b, where a < b, into
 * an Egyptian fraction.
 */

"use strict";

/**
 * Fibonacci-Sylvester greedy method. Repeatedly take the largest unit fraction that still fits:
 * 1/d with d = ceil(b / a). What remains, a/b - 1/d = (a*d - b) / (b*d), has a strictly smaller numerator
 * than a, so the numerators shrink and the process must stop, in at most a steps (the remainder reaches 0).
 * The denominators come out strictly increasing, so all terms are distinct. For 4/13 it yields the prompt's
 * 1/4 + 1/18 + 1/468.
 *
 * Returns the list of denominators [d1, d2, ...] meaning 1/d1 + 1/d2 + .... Requires 0 < a < b
 * (RangeError otherwise). The fraction need not be in lowest terms: 2/4 gives [2].
 *
 * The denominators can grow very fast (doubly exponentially in the worst case), so they are returned as
 * BigInts, which are exact like Python's unbounded integers.
 *
 * Time Complexity: O(a) steps, each on possibly large integers
 * Space Complexity: O(a) terms
 */
function egyptianFraction(a, b) {
  if (!(Number.isSafeInteger(a) && Number.isSafeInteger(b) && 0 < a && a < b)) {
    throw new RangeError("need integers with 0 < a < b");
  }
  let numerator = BigInt(a);
  let denominator = BigInt(b);
  const denominators = [];
  while (numerator !== 0n) {
    const q = denominator / numerator;
    const r = denominator % numerator;
    const d = r === 0n ? q : q + 1n; // ceil(b / a), exactly
    denominators.push(d);
    const newNumerator = numerator * d - denominator;
    denominator = denominator * d;
    numerator = newNumerator;
  }
  return denominators;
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

function listStr(values) {
  return `[${values.join(", ")}]`;
}

function listsEqual(x, y) {
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

/** Is the sum of 1/d over the denominators exactly a/b? (exact BigInt arithmetic) */
function sumsTo(denominators, a, b) {
  let num = 0n;
  let den = 1n;
  for (const d of denominators) {
    num = num * d + den;
    den = den * d;
  }
  return num * BigInt(b) === BigInt(a) * den;
}

function strictlyIncreasing(denominators) {
  for (let i = 0; i < denominators.length; i++) {
    if (denominators[i] < 1n || (i > 0 && denominators[i - 1] >= denominators[i])) {
      return false;
    }
  }
  return true;
}

function list(...values) {
  return values.map((v) => BigInt(v));
}

function runTests() {
  let result = egyptianFraction(4, 13);
  check(1, listsEqual(result, list(4, 18, 468)),
    `prompt example 4/13 = 1/4 + 1/18 + 1/468 | Expected: [4, 18, 468], Got: ${listStr(result)}`);

  const testCases = [
    [1, 2], [1, 7], // 1/7 is already a unit fraction
    [2, 3], [3, 4], [6, 7],
    [2, 4], // not in lowest terms
    [5, 6], [7, 15],
  ];
  const expecteds = [list(2), list(7), list(2, 6), list(2, 4), list(2, 3, 42), list(2),
    list(2, 3), list(3, 8, 120)];
  let number = 1;
  for (let i = 0; i < testCases.length; i++) {
    number++;
    result = egyptianFraction(testCases[i][0], testCases[i][1]);
    check(number, listsEqual(result, expecteds[i]), `${testCases[i][0]}/${testCases[i][1]}`
      + ` | Expected: ${listStr(expecteds[i])}, Got: ${listStr(result)}`);
  }

  number++;
  result = egyptianFraction(5, 121);
  let ok = sumsTo(result, 5, 121) && strictlyIncreasing(result) && result.length > 3;
  check(number, ok, "5/121 needs huge denominators; the exact sum still matches | Largest denominator has "
    + `${result[result.length - 1].toString().length} digits`);

  number++;
  const bad = [];
  for (let b = 2; b < 80; b++) {
    for (let a = 1; a < b; a++) {
      const denominators = egyptianFraction(a, b);
      if (!sumsTo(denominators, a, b) || !strictlyIncreasing(denominators)) {
        bad.push(`${a}/${b}`);
      }
    }
  }
  check(number, bad.length === 0, "every a/b with b < 80: the exact sum equals a/b and the denominators are distinct "
    + `and increasing | Bad: ${listStr(bad.slice(0, 3))}`);

  const invalid = [[0, 5], [5, 5], [6, 5], [-1, 3]];
  for (const pair of invalid) {
    number++;
    check(number, throwsError(() => egyptianFraction(pair[0], pair[1]), RangeError),
      `${pair[0]}/${pair[1]} raises IllegalArgumentException (RangeError)`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
