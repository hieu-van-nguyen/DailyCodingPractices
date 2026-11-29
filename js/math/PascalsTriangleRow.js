/*
 * This problem was asked by Stitch Fix.
 *
 * Pascal's triangle is a triangular array of integers constructed with the
 * following formula:
 *
 * - The first row consists of the number 1.
 * - For each subsequent row, each element is the sum of the numbers directly
 *   above it, on either side.
 *
 * For example, here are the first few rows:
 *
 *     1
 *    1 1
 *   1 2 1
 *  1 3 3 1
 * 1 4 6 4 1
 *
 * Given an input k, return the kth row of Pascal's triangle.
 *
 * Bonus: Can you do this using only O(k) space?
 */

"use strict";

/**
 * Rows are numbered from 1, as in the prompt: row 1 is [1], row 2 is [1, 1], row 5 is [1, 4, 6, 4, 1]. (The
 * common 0-indexed convention would call that row 4.) Entries are BigInt because they grow like 2^k
 * (the tests go to row 1001).
 *
 * O(k) space, no stored triangle: keep one array and turn row r into row r + 1 in place. Extend the row
 * by a 0, then walk from the right, adding each element's left neighbour into it (row[j] += row[j - 1]).
 * Going right to left means row[j - 1] is still last row's value when it is used.
 *
 * Throws RangeError for k < 1.
 *
 * Time Complexity: O(k^2)
 * Space Complexity: O(k)
 */
function pascalRow(k) {
  if (k < 1) {
    throw new RangeError("k must be at least 1");
  }
  const row = new Array(k).fill(0n);
  row[0] = 1n;
  for (let length = 1; length < k; length++) {
    // row currently holds `length` entries; the new entry at index `length` starts as 0
    for (let j = length; j > 0; j--) {
      row[j] = row[j] + row[j - 1];
    }
  }
  return row;
}

/**
 * The same row in O(k) time and space from the binomial coefficients: entry j of row k is C(k - 1, j), and
 * each coefficient follows from the previous one, C(n, j + 1) = C(n, j) * (n - j) / (j + 1), an exact
 * integer division at every step.
 */
function pascalRowByFormula(k) {
  if (k < 1) {
    throw new RangeError("k must be at least 1");
  }
  const n = k - 1;
  const row = new Array(k).fill(0n);
  row[0] = 1n;
  for (let j = 0; j < n; j++) {
    row[j + 1] = (row[j] * BigInt(n - j)) / BigInt(j + 1);
  }
  return row;
}

/** Independent oracle: the whole triangle built row by row from the prompt's rule. */
function pascalTriangle(rows) {
  const triangle = new Array(rows);
  triangle[0] = [1n];
  for (let r = 1; r < rows; r++) {
    const previous = triangle[r - 1];
    const next = new Array(previous.length + 1).fill(0n);
    next[0] = 1n;
    for (let i = 0; i < previous.length - 1; i++) {
      next[i + 1] = previous[i] + previous[i + 1];
    }
    next[previous.length] = 1n;
    triangle[r] = next;
  }
  return triangle;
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

function big(...values) {
  return values.map((v) => BigInt(v));
}

function arr(row) {
  return "[" + row.join(", ") + "]";
}

function sumOf(row) {
  let sum = 0n;
  for (const v of row) sum += v;
  return sum;
}

function runTests() {
  const expectedRows = [big(1), big(1, 1), big(1, 2, 1), big(1, 3, 3, 1), big(1, 4, 6, 4, 1)];
  for (let k = 1; k <= expectedRows.length; k++) {
    const result = pascalRow(k);
    check(k, arraysEqual(result, expectedRows[k - 1]), `row ${k} (the prompt's triangle) | Expected: `
      + `${arr(expectedRows[k - 1])}, Got: ${arr(result)}`);
  }

  const sixth = pascalRow(6);
  check(6, arraysEqual(sixth, big(1, 5, 10, 10, 5, 1)), `row 6 | Got: ${arr(sixth)}`);

  const triangle = pascalTriangle(40);
  let ok = true;
  for (let k = 1; k <= 40; k++) {
    ok = ok && arraysEqual(pascalRow(k), triangle[k - 1]) && arraysEqual(triangle[k - 1], pascalRowByFormula(k));
  }
  check(7, ok, "rows 1-40 equal the full triangle and the binomial formula");

  ok = true;
  for (let k = 1; k < 30; k++) {
    const row = pascalRow(k);
    ok = ok && sumOf(row) === 2n ** BigInt(k - 1) && arraysEqual(row, row.slice().reverse());
  }
  check(8, ok, "each row sums to 2^(k-1) and is symmetric");

  const row = pascalRowByFormula(1001);
  const sum = sumOf(row);
  let central = 1n;                       // C(1000, 500) = (501 * ... * 1000) / 500!
  let factorial500 = 1n;
  for (let i = 1; i <= 500; i++) {
    central *= BigInt(500 + i);
    factorial500 *= BigInt(i);
  }
  central /= factorial500;
  ok = sum === 2n ** 1000n && arraysEqual(row, pascalRow(1001)) && row[500] === central;
  check(9, ok, "row 1001: both methods agree, sum 2^1000, middle entry C(1000, 500)");

  const errors = [];
  for (const bad of [0, -3]) {
    if (!throwsError(() => pascalRow(bad), RangeError)) errors.push(`pascalRow(${bad})`);
    if (!throwsError(() => pascalRowByFormula(bad), RangeError)) errors.push(`pascalRowByFormula(${bad})`);
  }
  check(10, errors.length === 0, `k < 1 raises RangeError in both versions | Accepted: [${errors.join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
