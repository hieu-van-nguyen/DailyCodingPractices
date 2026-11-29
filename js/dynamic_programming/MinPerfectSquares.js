/*
 * This problem was asked by Facebook.
 *
 * Given a positive integer n, find the smallest number of squared integers
 * which sum to n.
 *
 * For example, given n = 13, return 2 since 13 = 3^2 + 2^2 = 9 + 4.
 *
 * Given n = 27, return 3 since 27 = 3^2 + 3^2 + 3^2 = 9 + 9 + 9.
 *
 * This problem was asked by Uber.
 *
 * Write a program that determines the smallest number of perfect squares that
 * sum up to N.
 *
 * Here are a few examples:
 *
 * Given N = 4, return 1 (4)
 * Given N = 17, return 2 (16 + 1)
 * Given N = 18, return 2 (9 + 9)
 */

"use strict";

/** Integer square root: the largest r with r * r <= n (n must be a non-negative safe integer). */
function isqrt(n) {
  let r = Math.floor(Math.sqrt(n));
  while (r * r > n) {
    r--;
  }
  while ((r + 1) * (r + 1) <= n) {
    r++;
  }
  return r;
}

/**
 * best[k] is the fewest perfect squares summing to k:
 * best[k] = 1 + min(best[k - s*s]) over squares s*s <= k. (Lagrange's
 * four-square theorem guarantees the answer is never more than 4.)
 *
 * Throws RangeError for n < 0; n = 0 needs zero squares.
 *
 * Time Complexity: O(n * sqrt(n))
 * Space Complexity: O(n)
 */
function minSquares(n) {
  if (n < 0) {
    throw new RangeError("n must be non-negative");
  }
  const best = new Array(n + 1).fill(0);
  for (let k = 1; k <= n; k++) {
    let min = 2147483647;
    for (let s = 1; s * s <= k; s++) {
      min = Math.min(min, best[k - s * s]);
    }
    best[k] = 1 + min;
  }
  return best[n];
}

/**
 * Number theory instead of a table (Lagrange's four-square theorem plus
 * Legendre's three-square theorem), O(sqrt(n)) time and O(1) space:
 * - 0 if n = 0;
 * - 1 if n is itself a perfect square;
 * - 4 if n has the form 4^a * (8b + 7): strip factors of 4, and if the
 *   remainder is 7 mod 8 it is NOT a sum of three squares, so it needs four;
 * - 2 if n = x^2 + y^2 for some x (try each x up to sqrt(n));
 * - otherwise 3.
 * Throws RangeError for n < 0 (or for n beyond the safe-integer range, where Numbers would lose exactness).
 * Works for any non-negative safe integer.
 *
 * Time Complexity: O(sqrt(n))
 * Space Complexity: O(1)
 */
function minSquaresFast(n) {
  if (n < 0) {
    throw new RangeError("n must be non-negative");
  }
  if (!Number.isSafeInteger(n)) {
    throw new RangeError("n must be a safe integer");
  }
  if (n === 0) {
    return 0;
  }
  const root = isqrt(n);
  if (root * root === n) {
    return 1;
  }
  let rest = n;
  while (rest % 4 === 0) {
    rest /= 4;
  }
  if (rest % 8 === 7) {
    return 4;
  }
  for (let x = 1; x <= root; x++) {
    const remainder = n - x * x;
    const r = isqrt(remainder);
    if (r * r === remainder) {
      return 2;
    }
  }
  return 3;
}

// --- Test Suite ---

const listStr = (arr) => `[${arr.join(", ")}]`;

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

function runTests() {
  const testCases = [
    [13, 2],
    [27, 3],
    [0, 0],
    [1, 1],
    [2, 2], // 1 + 1
    [4, 1], // a perfect square
    [7, 4], // 4 + 1 + 1 + 1 -- needs the full four
    [12, 3], // 4 + 4 + 4
    [100, 1],
    [99, 3], // 81 + 9 + 9
    [6175, 4], // of the form 4^a (8b + 7) -> needs four
  ];

  let testNumber = 0;
  for (const tc of testCases) {
    testNumber++;
    const result = minSquares(tc[0]);
    check(testNumber, result === tc[1], `minSquares(${tc[0]}) | Expected: ${tc[1]}, Got: ${result}`);
  }

  // Lagrange: nothing needs more than 4.
  testNumber++;
  let worst = 0;
  for (let n = 0; n < 300; n++) {
    worst = Math.max(worst, minSquares(n));
  }
  check(testNumber, worst === 4, `no n below 300 needs more than 4 squares | Max: ${worst}`);

  const second = [[4, 1], [17, 2], [18, 2]]; // the second prompt's examples
  for (const tc of second) {
    testNumber++;
    const result = minSquares(tc[0]);
    const fast = minSquaresFast(tc[0]);
    check(
      testNumber,
      result === tc[1] && tc[1] === fast,
      `second prompt: N = ${tc[0]} | Expected: ${tc[1]}, Got: ${result}, number theory: ${fast}`
    );
  }

  testNumber++;
  const bad = [];
  for (let n = 0; n < 3000; n++) {
    if (minSquares(n) !== minSquaresFast(n)) {
      bad.push(n);
    }
  }
  check(
    testNumber,
    bad.length === 0,
    `the O(sqrt n) number-theory version equals the DP for every n below 3000 | Bad: ${listStr(bad.slice(0, 3))}`
  );

  testNumber++;
  const pow4 = 2 ** 40; // 4^20
  const hugeA = minSquaresFast(1000000000000 + 7);
  check(
    testNumber,
    hugeA >= 1 && hugeA <= 4 && minSquaresFast(pow4 * 7) === 4 && minSquaresFast(100000000000000) === 1,
    "huge n (10^12 + 7, 7 * 4^20, 10^14) need no table"
  );

  testNumber++;
  check(
    testNumber,
    throwsError(() => minSquaresFast(-1), RangeError),
    "n=-1 raises RangeError (fast version)"
  );

  testNumber++;
  check(testNumber, throwsError(() => minSquares(-1), RangeError), "n=-1 raises RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
