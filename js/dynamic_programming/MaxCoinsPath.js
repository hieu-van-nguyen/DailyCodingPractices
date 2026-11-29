/*
 * This question was asked by Zillow.
 *
 * You are given a 2-d matrix where each cell represents number of coins in
 * that cell. Assuming we start at matrix[0][0], and can only move right or
 * down, find the maximum number of coins you can collect by the bottom
 * right corner.
 *
 * For example, in this matrix
 *
 * 0 3 1 1
 * 2 0 0 4
 * 1 5 3 1
 *
 * The most we can collect is 0 + 2 + 1 + 5 + 3 + 1 = 12 coins.
 */

"use strict";

/**
 * The best total for reaching a cell is that cell's coins plus the better of the totals for the cell above and
 * the cell to the left (the only two cells you can arrive from). A single rolling row is enough because each
 * row depends only on the previous one. The input matrix is not modified. An empty matrix (or one whose first
 * row is empty) gives 0. Totals are accumulated in a Number (RangeError if a total leaves the safe-integer
 * range).
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(cols)
 */
function maxCoins(matrix) {
  if (matrix.length === 0 || matrix[0].length === 0) {
    return 0;
  }
  const cols = matrix[0].length;
  const best = new Array(cols).fill(0);
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r];
    for (let c = 0; c < cols; c++) {
      if (r === 0 && c === 0) {
        best[c] = row[c];
      } else if (r === 0) {
        best[c] = best[c - 1] + row[c];
      } else if (c === 0) {
        best[c] = best[c] + row[c];
      } else {
        best[c] = Math.max(best[c], best[c - 1]) + row[c];
      }
      if (!Number.isSafeInteger(best[c])) {
        throw new RangeError("total exceeds the safe integer range");
      }
    }
  }
  return best[cols - 1];
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function deepEqual(a, b) {
  return require("node:util").isDeepStrictEqual(a, b);
}

function runTests() {
  const MAX_VALUE = 2147483647;
  const matrices = [
    [[0, 3, 1, 1], [2, 0, 0, 4], [1, 5, 3, 1]],
    [[5]],
    [[1, 2, 3]],              // single row
    [[1], [2], [3]],          // single column
    [],
    [[0, 0], [0, 0]],
    [[1, 2], [5, 1]],         // down-then-right beats right-then-down
  ];
  const expecteds = [12, 5, 6, 6, 0, 0, 7];

  let testNumber = 0;
  for (let i = 0; i < matrices.length; i++) {
    testNumber++;
    const result = maxCoins(matrices[i]);
    check(testNumber, result === expecteds[i],
      `matrix=${JSON.stringify(matrices[i]).replace(/,/g, ", ")} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const matrix = [[0, 3, 1, 1], [2, 0, 0, 4], [1, 5, 3, 1]];
  const snapshot = matrix.map((row) => row.slice());
  maxCoins(matrix);
  check(testNumber, deepEqual(matrix, snapshot), "input matrix is not modified");

  testNumber++;
  const huge = [[MAX_VALUE, MAX_VALUE], [MAX_VALUE, MAX_VALUE]];
  check(testNumber, maxCoins(huge) === 3 * MAX_VALUE,
    `totals beyond the int range are accumulated exactly | Got: ${maxCoins(huge)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
