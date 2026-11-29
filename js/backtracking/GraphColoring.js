/*
 * This problem was asked by Google.
 *
 * Given an undirected graph represented as an adjacency matrix and an
 * integer k, write a function to determine whether each vertex in the
 * graph can be colored such that no two adjacent vertices share the same
 * color using at most k colors.
 */

"use strict";

/**
 * True when no neighbour of `vertex` already has `color`; color 0 means "not colored yet".
 *
 * @param {number[][]} matrix Adjacency matrix.
 * @param {number[]} colors Current color of each vertex (0 = uncolored).
 * @param {number} vertex The vertex being colored.
 * @param {number} color The candidate color.
 * @returns {boolean}
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function isSafe(matrix, colors, vertex, color) {
  for (let neighbor = 0; neighbor < matrix.length; neighbor++) {
    if (matrix[vertex][neighbor] !== 0 && colors[neighbor] === color) {
      return false;
    }
  }
  return true;
}

/**
 * Backtracking: assign colors 1..k to vertices one at a time, skipping any color that conflicts with an
 * already-colored neighbor. If every vertex gets colored, return true; if every color fails for some vertex no
 * matter what came before, backtrack and try the previous vertex's next color.
 *
 * The matrix is expected to be square; any non-zero entry means "adjacent".
 *
 * Time Complexity: O(k^n) worst case, where n is the number of vertices (pruned by the adjacency check in
 * practice)
 * Space Complexity: O(n) for the color assignment and recursion depth
 */
function canColor(matrix, k) {
  const colors = new Array(matrix.length).fill(0);
  return assign(matrix, k, colors, 0);
}

function assign(matrix, k, colors, vertex) {
  if (vertex === matrix.length) {
    return true;
  }
  for (let color = 1; color <= k; color++) {
    if (isSafe(matrix, colors, vertex, color)) {
      colors[vertex] = color;
      if (assign(matrix, k, colors, vertex + 1)) {
        return true;
      }
      colors[vertex] = 0;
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
  // Triangle (3-cycle): every vertex adjacent to both others -> needs 3 colors.
  const triangle = [
    [0, 1, 1],
    [1, 0, 1],
    [1, 1, 0],
  ];
  const result1 = canColor(triangle, 3);
  check(1, result1, `Triangle, k=3 | Expected: true, Got: ${result1}`);

  const result2 = canColor(triangle, 2);
  check(2, !result2, `Triangle, k=2 | Expected: false, Got: ${result2}`);

  // 4-cycle (bipartite) is 2-colorable.
  const square = [
    [0, 1, 0, 1],
    [1, 0, 1, 0],
    [0, 1, 0, 1],
    [1, 0, 1, 0],
  ];
  const result3 = canColor(square, 2);
  check(3, result3, `4-cycle, k=2 | Expected: true, Got: ${result3}`);

  const result4 = canColor(square, 1);
  check(4, !result4, `4-cycle, k=1 | Expected: false, Got: ${result4}`);

  // Single edge, k=1 -> impossible (two adjacent vertices can't share a color).
  const singleEdge = [
    [0, 1],
    [1, 0],
  ];
  const result5 = canColor(singleEdge, 1);
  check(5, !result5, `Single edge, k=1 | Expected: false, Got: ${result5}`);

  // Edgeless graph, k=1 -> trivially colorable.
  const edgeless = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const result6 = canColor(edgeless, 1);
  check(6, result6, `Edgeless graph, k=1 | Expected: true, Got: ${result6}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
