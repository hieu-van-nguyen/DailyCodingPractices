/*
 * This problem was asked by Amazon.
 *
 * Given a N by M matrix of numbers, print out the matrix in a clockwise
 * spiral.
 *
 * For example, given the following matrix:
 *
 * [[1,  2,  3,  4,  5],
 *  [6,  7,  8,  9,  10],
 *  [11, 12, 13, 14, 15],
 *  [16, 17, 18, 19, 20]]
 *
 * You should print out the following:
 *
 * 1
 * 2
 * 3
 * 4
 * 5
 * 10
 * 15
 * 20
 * 19
 * 18
 * 17
 * 16
 * 11
 * 6
 * 7
 * 8
 * 9
 * 14
 * 13
 * 12
 */

"use strict";

/**
 * Maintain four shrinking boundaries (top, bottom, left, right). Traverse the current top row
 * left-to-right, the current right column top-to-bottom, the current bottom row right-to-left, and the
 * current left column bottom-to-top, then shrink each boundary inward by one and repeat until the
 * boundaries cross.
 *
 * Returns the values in spiral order as an array (printing them one per line is then trivial). A matrix
 * with no rows or empty rows gives an empty array. All rows are assumed to have the same length as the
 * first row (a shorter row would yield undefined entries in JS, where Java raised
 * ArrayIndexOutOfBoundsException).
 *
 * Time Complexity: O(n * m)
 * Space Complexity: O(n * m) for the output array (O(1) extra otherwise)
 */
function spiralOrder(matrix) {
  const result = [];
  if (matrix.length === 0 || matrix[0].length === 0) {
    return result;
  }

  let top = 0;
  let bottom = matrix.length - 1;
  let left = 0;
  let right = matrix[0].length - 1;

  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) {
      result.push(matrix[top][c]);
    }
    top++;

    for (let r = top; r <= bottom; r++) {
      result.push(matrix[r][right]);
    }
    right--;

    if (top <= bottom) {
      for (let c = right; c >= left; c--) {
        result.push(matrix[bottom][c]);
      }
      bottom--;
    }

    if (left <= right) {
      for (let r = bottom; r >= top; r--) {
        result.push(matrix[r][left]);
      }
      left++;
    }
  }

  return result;
}

// --- Test Suite ---

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function toStr(a) {
  return `[${a.join(", ")}]`;
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const matrix = [
    [1, 2, 3, 4, 5],
    [6, 7, 8, 9, 10],
    [11, 12, 13, 14, 15],
    [16, 17, 18, 19, 20],
  ];
  const expected = [1, 2, 3, 4, 5, 10, 15, 20, 19, 18, 17, 16, 11, 6, 7, 8, 9, 14, 13, 12];
  const result = spiralOrder(matrix);
  check(1, arraysEqual(result, expected), `4x5 matrix | Expected: ${toStr(expected)}, Got: ${toStr(result)}`);

  const square = [[1, 2], [3, 4]];
  const result2 = spiralOrder(square);
  check(2, arraysEqual(result2, [1, 2, 4, 3]), `2x2 matrix | Expected: [1, 2, 4, 3], Got: ${toStr(result2)}`);

  const singleRow = [[1, 2, 3]];
  const result3 = spiralOrder(singleRow);
  check(3, arraysEqual(result3, [1, 2, 3]), `Single row | Expected: [1, 2, 3], Got: ${toStr(result3)}`);

  const singleCol = [[1], [2], [3]];
  const result4 = spiralOrder(singleCol);
  check(4, arraysEqual(result4, [1, 2, 3]), `Single column | Expected: [1, 2, 3], Got: ${toStr(result4)}`);

  const result5 = spiralOrder([]);
  check(5, result5.length === 0, `Empty matrix | Expected: [], Got: ${toStr(result5)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
