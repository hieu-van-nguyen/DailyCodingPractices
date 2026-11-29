/*
 * This problem was asked by Alibaba.
 *
 * Given an even number (greater than 2), return two prime numbers whose sum
 * will be equal to the given number.
 *
 * A solution will always exist. See Goldbach's conjecture.
 *
 * Example:
 *
 * Input: 4
 * Output: 2 + 2 = 4
 *
 * If there are more than one solution possible, return the
 * lexicographically smaller solution.
 *
 * If [a, b] is one solution with a <= b, and [c, d] is another solution
 * with c <= d, then
 *
 * [a, b] < [c, d]
 *
 * If a < c OR a==c AND b < d.
 */

"use strict";

/**
 * Trial-division primality test (odd divisors up to the square root).
 *
 * Time Complexity: O(sqrt(n))
 * Space Complexity: O(1)
 */
function isPrime(n) {
  if (n < 2) {
    return false;
  }
  if (n % 2 === 0) {
    return n === 2;
  }
  for (let divisor = 3; divisor * divisor <= n; divisor += 2) {
    if (n % divisor === 0) {
      return false;
    }
  }
  return true;
}

/**
 * Iterate the smaller addend a upward from 2; the first a for which both a and n - a are prime is,
 * by construction, the lexicographically smallest pair (smallest a wins, and b = n - a is then forced).
 *
 * Returns [a, n - a], or null if no pair exists (unreachable if Goldbach's conjecture holds for n).
 * Throws RangeError if n is not an even number greater than 2.
 *
 * Time Complexity: O(n * sqrt(n)) worst case (trial-division primality)
 * Space Complexity: O(1)
 */
function goldbachPair(n) {
  if (!Number.isSafeInteger(n) || n <= 2 || n % 2 !== 0) {
    throw new RangeError("n must be an even number greater than 2");
  }

  for (let a = 2; a <= Math.trunc(n / 2); a++) {
    if (isPrime(a) && isPrime(n - a)) {
      return [a, n - a];
    }
  }

  return null; // unreachable if Goldbach's conjecture holds for n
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

function arraysEqual(x, y) {
  return x !== null && y !== null && x.length === y.length && x.every((v, i) => v === y[i]);
}

function arrStr(x) {
  return x === null ? "null" : `[${x.join(", ")}]`;
}

function runTests() {
  const testCases = [
    [4, 2, 2],
    [6, 3, 3],
    [10, 3, 7], // lexicographically smaller than (5, 5)
    [28, 5, 23],
    [98, 19, 79],
    [100, 3, 97],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const expected = [testCase[1], testCase[2]];
    const result = goldbachPair(testCase[0]);
    check(number, arraysEqual(result, expected), `goldbachPair(${testCase[0]}) | Expected: ${arrStr(expected)}, Got: ${arrStr(result)}`);
  }

  for (const bad of [2, 7]) {
    number++;
    check(number, throwsError(() => goldbachPair(bad), RangeError), `goldbachPair(${bad}) raises IllegalArgumentException (RangeError)`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
