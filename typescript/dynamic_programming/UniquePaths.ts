/*
 * This problem was asked by Facebook.
 *
 * There is an N by M matrix of zeroes. Given N and M, write a function to
 * count the number of ways of starting at the top-left corner and getting
 * to the bottom-right corner. You can only move right or down.
 *
 * For example, given a 2 by 2 matrix, you should return 2, since there are
 * two ways to get to the bottom-right:
 *
 * Right, then down
 * Down, then right
 * Given a 5 by 5 matrix, there are 70 ways to get to the bottom-right.
 */

export {};

/** Thrown for invalid arguments (Java IllegalArgumentException). */
class IllegalArgumentError extends Error {}

const INT64_MIN = -(2n ** 63n);
const INT64_MAX = 2n ** 63n - 1n;

/** Java Math.addExact on long (bigint here): throws RangeError beyond the signed 64-bit range. */
function addExact(a: bigint, b: bigint): bigint {
  const sum = a + b;
  if (sum < INT64_MIN || sum > INT64_MAX) {
    throw new RangeError("long overflow");
  }
  return sum;
}

/**
 * The number of ways to reach cell (r, c) is the number of ways to reach the cell above it plus the number of
 * ways to reach the cell to its left (those are the only two moves that lead here). Row 0 and column 0 can
 * only be reached one way each (a straight line of rights or downs), seeding the DP.
 *
 * Only the previous row is ever needed, so the table collapses to a single rolling row of width m.
 *
 * The answer is C(n + m - 2, n - 1); it is a bigint holding a Java long, and `addExact` turns a result beyond
 * the long range into a RangeError (Java ArithmeticException) instead of a silent wrap. n and m must be at
 * least 1 (IllegalArgumentError otherwise; the Python version returns 1 for n = 0 and raises IndexError for
 * m = 0, neither of which is a meaningful grid).
 *
 * Time Complexity: O(n * m)
 * Space Complexity: O(m)
 */
function uniquePaths(n: number, m: number): bigint {
  if (n < 1 || m < 1) {
    throw new IllegalArgumentError("n and m must be at least 1");
  }
  const row: bigint[] = new Array<bigint>(m).fill(1n);
  for (let r = 1; r < n; r++) {
    for (let c = 1; c < m; c++) {
      row[c] = addExact(row[c], row[c - 1]);
    }
  }
  return row[m - 1];
}

/** Independent oracle: the closed form C(n + m - 2, n - 1) with exact big integers. */
function uniquePathsBinomial(n: number, m: number): bigint {
  let result = 1n;
  const k = Math.min(n, m) - 1;
  const top = n + m - 2;
  for (let i = 1; i <= k; i++) {
    result = (result * BigInt(top - k + i)) / BigInt(i);
  }
  return result;
}

/** Java BigInteger.longValueExact: throws RangeError when the value does not fit a signed 64-bit long. */
function longValueExact(x: bigint): bigint {
  if (x < INT64_MIN || x > INT64_MAX) {
    throw new RangeError("BigInteger out of long range");
  }
  return x;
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
  const cases: number[][] = [
    [2, 2, 2],
    [5, 5, 70],
    [1, 1, 1], // single cell, already at destination
    [1, 5, 1], // single row -- only one path (all rights)
    [5, 1, 1], // single column -- only one path (all downs)
    [3, 7, 28], // C(8,2) = 28
  ];
  let number = 0;
  for (const c of cases) {
    number++;
    const result = uniquePaths(c[0], c[1]);
    check(number, result === BigInt(c[2]), `uniquePaths(${c[0]}, ${c[1]}) | Expected: ${c[2]}, Got: ${result}`);
  }

  number++;
  let mismatches = 0;
  for (let n = 1; n <= 30; n++) {
    for (let m = 1; m <= 30; m++) {
      if (uniquePaths(n, m) !== uniquePathsBinomial(n, m)) {
        mismatches++;
      }
    }
  }
  check(number, mismatches === 0, `every n, m in 1..30 matches the closed form C(n + m - 2, n - 1) | Mismatches: ${mismatches}`);

  number++;
  let overflowDetected: boolean;
  try {
    uniquePaths(70, 70);
    overflowDetected = false;
  } catch (e: unknown) {
    overflowDetected = e instanceof RangeError;
  }
  let invalidRejected: boolean;
  try {
    uniquePaths(0, 3);
    invalidRejected = false;
  } catch (e: unknown) {
    invalidRejected = e instanceof IllegalArgumentError;
  }
  const largestFits = uniquePaths(34, 34) === longValueExact(uniquePathsBinomial(34, 34));
  check(
    number,
    overflowDetected && invalidRejected && largestFits,
    "a result beyond the long range throws ArithmeticException, C(66, 33) still fits, " +
      "and n < 1 throws IllegalArgumentException",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
