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

export {};

/** Thrown for invalid arguments (Java IllegalArgumentException). */
class IllegalArgumentError extends Error {}

/**
 * Integer square root: the largest r with r * r <= n (n must be non-negative).
 * Java used long; every n used here is below 2^53 and r * r stays exact, so number is fine.
 */
function isqrt(n: number): number {
  let r: number = Math.floor(Math.sqrt(n));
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
 * Throws IllegalArgumentError for n < 0; n = 0 needs zero squares.
 *
 * Time Complexity: O(n * sqrt(n))
 * Space Complexity: O(n)
 */
function minSquares(n: number): number {
  if (n < 0) {
    throw new IllegalArgumentError("n must be non-negative");
  }
  const best: number[] = new Array<number>(n + 1).fill(0);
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
 *
 * Throws IllegalArgumentError for n < 0. Works for any non-negative integer up to about 2^52
 * (Java's long is replaced by number; all values in the tests are far below 2^53).
 *
 * Time Complexity: O(sqrt(n))
 * Space Complexity: O(1)
 */
function minSquaresFast(n: number): number {
  if (n < 0) {
    throw new IllegalArgumentError("n must be non-negative");
  }
  if (n === 0) {
    return 0;
  }
  const root: number = isqrt(n);
  if (root * root === n) {
    return 1;
  }
  let rest: number = n;
  while (rest % 4 === 0) {
    rest = Math.trunc(rest / 4);
  }
  if (rest % 8 === 7) {
    return 4;
  }
  for (let x = 1; x <= root; x++) {
    const remainder: number = n - x * x;
    const r: number = isqrt(remainder);
    if (r * r === remainder) {
      return 2;
    }
  }
  return 3;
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
  const testCases: number[][] = [
    [13, 2],
    [27, 3],
    [0, 0],
    [1, 1],
    [2, 2],         // 1 + 1
    [4, 1],         // a perfect square
    [7, 4],         // 4 + 1 + 1 + 1 -- needs the full four
    [12, 3],        // 4 + 4 + 4
    [100, 1],
    [99, 3],        // 81 + 9 + 9
    [6175, 4],      // of the form 4^a (8b + 7) -> needs four
  ];

  let testNumber = 0;
  for (const tc of testCases) {
    testNumber++;
    const result: number = minSquares(tc[0]);
    check(testNumber, result === tc[1], `minSquares(${tc[0]}) | Expected: ${tc[1]}, Got: ${result}`);
  }

  // Lagrange: nothing needs more than 4.
  testNumber++;
  let worst = 0;
  for (let n = 0; n < 300; n++) {
    worst = Math.max(worst, minSquares(n));
  }
  check(testNumber, worst === 4, `no n below 300 needs more than 4 squares | Max: ${worst}`);

  const second: number[][] = [[4, 1], [17, 2], [18, 2]];   // the second prompt's examples
  for (const tc of second) {
    testNumber++;
    const result: number = minSquares(tc[0]);
    const fast: number = minSquaresFast(tc[0]);
    check(testNumber, result === tc[1] && tc[1] === fast, `second prompt: N = ${tc[0]} | Expected: ${tc[1]}, Got: ${result}, number theory: ${fast}`);
  }

  testNumber++;
  const bad: number[] = [];
  for (let n = 0; n < 3000; n++) {
    if (minSquares(n) !== minSquaresFast(n)) {
      bad.push(n);
    }
  }
  check(testNumber, bad.length === 0, `the O(sqrt n) number-theory version equals the DP for every n below 3000 | Bad: [${bad.slice(0, Math.min(3, bad.length)).join(", ")}]`);

  testNumber++;
  const pow4: number = 2 ** 40;   // 4^20
  const hugeA: number = minSquaresFast(1000000000000 + 7);
  check(testNumber, hugeA >= 1 && hugeA <= 4 && minSquaresFast(pow4 * 7) === 4 && minSquaresFast(100000000000000) === 1,
    "huge n (10^12 + 7, 7 * 4^20, 10^14) need no table");

  testNumber++;
  let raised = false;
  try {
    minSquaresFast(-1);
  } catch (e: unknown) {
    raised = e instanceof IllegalArgumentError;
  }
  check(testNumber, raised, "n=-1 raises IllegalArgumentException (fast version)");

  testNumber++;
  raised = false;
  try {
    minSquares(-1);
  } catch (e: unknown) {
    raised = e instanceof IllegalArgumentError;
  }
  check(testNumber, raised, "n=-1 raises IllegalArgumentException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
