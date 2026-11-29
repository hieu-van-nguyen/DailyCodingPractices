/*
 * This problem was asked by Facebook.
 *
 * Given an N by N matrix, rotate it by 90 degrees clockwise.
 *
 * For example, given the following matrix:
 *
 * [[1, 2, 3],
 *  [4, 5, 6],
 *  [7, 8, 9]]
 *
 * you should return:
 *
 * [[7, 4, 1],
 *  [8, 5, 2],
 *  [9, 6, 3]]
 *
 * Follow-up: What if you couldn't use any extra space?
 */

"use strict";

/**
 * With extra space: reading the original column by column from the bottom row up gives each new row
 * (new[c][r] = old[rows - 1 - r][c]). The input is not modified. Works for any rectangular matrix
 * (the result is cols x rows); an empty matrix gives an empty matrix.
 *
 * Throws RangeError if the rows have different lengths.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n^2)
 */
function rotateClockwise(matrix) {
  const rows = matrix.length;
  if (rows === 0) {
    return [];
  }
  const cols = matrix[0].length;
  for (const row of matrix) {
    if (row.length !== cols) {
      throw new RangeError("all rows must have the same length");
    }
  }
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      result[c][r] = matrix[rows - 1 - r][c];
    }
  }
  return result;
}

/**
 * Follow-up, no extra space: rotate one square "ring" at a time. For each position (i, j) on the top edge
 * of a ring, move four cells around the ring in a cycle (top <- left <- bottom <- right <- top),
 * using a single temporary variable. Each ring layer is handled independently, working from the outside in.
 *
 * Mutates `matrix` and returns it. Throws RangeError if the matrix is not square.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(1)
 */
function rotateClockwiseInPlace(matrix) {
  const n = matrix.length;
  for (const row of matrix) {
    if (row.length !== n) {
      throw new RangeError("matrix must be square");
    }
  }
  for (let layer = 0; layer < Math.trunc(n / 2); layer++) {
    const first = layer;
    const last = n - 1 - layer;
    for (let i = first; i < last; i++) {
      const offset = i - first;
      const top = matrix[first][i];
      matrix[first][i] = matrix[last - offset][first]; // left   -> top
      matrix[last - offset][first] = matrix[last][last - offset]; // bottom -> left
      matrix[last][last - offset] = matrix[i][last]; // right  -> bottom
      matrix[i][last] = top; // top    -> right
    }
  }
  return matrix;
}

// --- Test Suite ---

function deepEqual(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  return a === b;
}

function toStr(a) {
  return Array.isArray(a) ? `[${a.map(toStr).join(", ")}]` : String(a);
}

function copyOf(matrix) {
  return matrix.map((row) => row.slice());
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const matrices = [
    [[1, 2, 3], [4, 5, 6], [7, 8, 9]],
    [[1]],
    [[1, 2], [3, 4]],
    [],
    [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]],
    [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15], [16, 17, 18, 19, 20], [21, 22, 23, 24, 25]],
  ];
  const expecteds = [
    [[7, 4, 1], [8, 5, 2], [9, 6, 3]],
    [[1]],
    [[3, 1], [4, 2]],
    [],
    [[13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3], [16, 12, 8, 4]],
    [[21, 16, 11, 6, 1], [22, 17, 12, 7, 2], [23, 18, 13, 8, 3], [24, 19, 14, 9, 4], [25, 20, 15, 10, 5]],
  ];

  let number = 0;
  for (let i = 0; i < matrices.length; i++) {
    number++;
    const matrix = matrices[i];
    const snapshot = copyOf(matrix);
    const result = rotateClockwise(matrix);
    const ok = deepEqual(result, expecteds[i]) && deepEqual(matrix, snapshot);
    check(number, ok, `copy version, n=${matrix.length} | Expected: ${toStr(expecteds[i])}, Got: ${toStr(result)}`);
  }

  for (let i = 0; i < matrices.length; i++) {
    number++;
    const target = copyOf(matrices[i]);
    const result = rotateClockwiseInPlace(target);
    const ok = deepEqual(result, expecteds[i]) && result === target;
    check(number, ok, `in-place version, n=${matrices[i].length} (same object returned) | Expected: ${toStr(expecteds[i])}, Got: ${toStr(result)}`);
  }

  // Four quarter-turns must give back the original.
  number++;
  const original = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  const turned = copyOf(original);
  for (let i = 0; i < 4; i++) {
    rotateClockwiseInPlace(turned);
  }
  check(number, deepEqual(turned, original), `four in-place rotations restore the matrix | Got: ${toStr(turned)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
