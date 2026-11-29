/*
 * This problem was asked by Apple.
 *
 * Suppose you have a multiplication table that is N by N. That is, a 2D
 * array where the value at the i-th row and j-th column is (i + 1) *
 * (j + 1) (if 0-indexed) or i * j (if 1-indexed).
 *
 * Given integers N and X, write a function that returns the number of
 * times X appears as a value in an N by N multiplication table.
 *
 * For example, given N = 6 and X = 12, you should return 4, since the
 * multiplication table looks like this:
 *
 * 1  2  3  4  5  6
 * 2  4  6  8  10 12
 * 3  6  9  12 15 18
 * 4  8  12 16 20 24
 * 5  10 15 20 25 30
 * 6  12 18 24 30 36
 *
 * And there are 4 12's in the table.
 */

export {};

/**
 * A cell (i, j) with 1 <= i, j <= n holds value i * j. X appears once for every divisor pair (i, j) of X
 * where both i and j are at most n -- so instead of scanning the whole n*n table, scan only the divisors i
 * of X in [1, n] and check whether the matching co-divisor X / i also fits within n. A non-positive x
 * (or n) gives 0.
 *
 * Uses plain numbers (Java long): all values here stay far below 2^53.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function countOccurrences(n: number, x: number): number {
  if (x <= 0) {
    return 0;
  }

  let count = 0;
  for (let i = 1; i <= n; i++) {
    if (x % i === 0) {
      const j = Math.trunc(x / i);
      if (j <= n) {
        count++;
      }
    }
  }
  return count;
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
    [6, 12, 4],
    [6, 1, 1], // only (1,1)
    [6, 36, 1], // only (6,6)
    [6, 37, 0], // not achievable within a 6x6 table
    [1, 1, 1], // trivial 1x1 table
    [10, 0, 0], // X <= 0 can never appear (table values start at 1)
  ];

  for (let i = 0; i < testCases.length; i++) {
    const n = testCases[i][0];
    const x = testCases[i][1];
    const expected = testCases[i][2];
    const result = countOccurrences(n, x);
    check(i + 1, result === expected, `countOccurrences(n=${n}, x=${x}) | Expected: ${expected}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
