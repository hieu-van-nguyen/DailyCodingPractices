/*
 * This problem was asked by Microsoft.
 *
 * Given a 2D matrix of characters and a target word, write a function that
 * returns whether the word can be found in the matrix by going
 * left-to-right, or up-to-down.
 *
 * For example, given the following matrix:
 *
 * [['F', 'A', 'C', 'I'],
 *  ['O', 'B', 'Q', 'P'],
 *  ['A', 'N', 'O', 'B'],
 *  ['M', 'A', 'S', 'S']]
 *
 * and the target word 'FOAM', you should return true, since it's the
 * leftmost column. Similarly, given the target word 'MASS', you should
 * return true, since it's the last row.
 */

"use strict";

/**
 * Only two directions are allowed -- left-to-right along a row, or top-to-bottom along a column (no
 * reverse, no diagonal) -- so the whole matrix reduces to a set of row-strings and column-strings, and the
 * question becomes a plain substring check against each one.
 *
 * Returns false for a matrix with no rows or empty rows. All rows are assumed to have the same
 * length as the first row (a shorter row would produce "undefined" cells, unlike Java's
 * ArrayIndexOutOfBoundsException).
 *
 * @param {string[][]} matrix Rows of single-character strings.
 * @param {string} word The target word.
 * @returns {boolean} Whether the word runs along a row or down a column.
 *
 * Time Complexity: O(rows * cols), to build the row/column strings; substring search is linear in
 * string length
 * Space Complexity: O(rows * cols), for the row/column strings
 */
function wordSearch(matrix, word) {
  if (matrix.length === 0 || matrix[0].length === 0) {
    return false;
  }

  const rows = matrix.length;
  const cols = matrix[0].length;

  for (const row of matrix) {
    if (row.join("").includes(word)) {
      return true;
    }
  }

  for (let c = 0; c < cols; c++) {
    const column = [];
    for (let r = 0; r < rows; r++) {
      column.push(matrix[r][c]);
    }
    if (column.join("").includes(word)) {
      return true;
    }
  }

  return false;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const matrix = [
    ["F", "A", "C", "I"],
    ["O", "B", "Q", "P"],
    ["A", "N", "O", "B"],
    ["M", "A", "S", "S"],
  ];

  const words = [
    "FOAM", // leftmost column, top-to-bottom
    "MASS", // last row, left-to-right
    "ACIP", // not a contiguous straight run
    "MAOF", // 'FOAM' spelled backwards -- must NOT match (no reverse)
    "BQ", // contiguous substring within row 1
    "XYZ", // not present at all
  ];
  const expecteds = [true, true, false, false, true, false];

  for (let i = 0; i < words.length; i++) {
    const result = wordSearch(matrix, words[i]);
    check(i + 1, result === expecteds[i], `word='${words[i]}' | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
