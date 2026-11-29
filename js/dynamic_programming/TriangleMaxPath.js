/*
 * This problem was asked by Google.
 *
 * You are given an array of arrays of integers, where each array
 * corresponds to a row in a triangle of numbers. For example,
 * [[1], [2, 3], [1, 5, 1]] represents the triangle:
 *
 *   1
 *  2 3
 * 1 5 1
 *
 * We define a path in the triangle to start at the top and go down one row
 * at a time to an adjacent value, eventually ending with an entry on the
 * bottom row. For example, 1 -> 3 -> 5. The weight of the path is the sum
 * of the entries.
 *
 * Write a program that returns the weight of the maximum weight path
 */

"use strict";

/**
 * Bottom-up DP. From entry j of a row you may step to entry j or j + 1 of the row below, so the best weight
 * starting at (row, j) is its value plus the larger of the two best weights below. Fold the triangle upward
 * one row at a time, keeping only one row of running bests; the single value left at the top is the answer.
 * Negative entries are fine. The input is not modified, and an empty triangle weighs 0. Row r is expected to
 * hold r + 1 entries (a shorter row yields NaN / a RangeError-like failure rather than a meaningful result).
 *
 * Time Complexity: O(n) for n total entries
 * Space Complexity: O(r) for r rows
 */
function maxPathWeight(triangle) {
  if (triangle.length === 0) {
    return 0;
  }
  const last = triangle[triangle.length - 1];
  let best = last.slice();
  for (let r = triangle.length - 2; r >= 0; r--) {
    const row = triangle[r];
    const next = new Array(row.length);
    for (let j = 0; j < row.length; j++) {
      next[j] = row[j] + Math.max(best[j], best[j + 1]);
    }
    best = next;
  }
  return best[0];
}

/** Independent oracle: enumerate every top-to-bottom path. */
function maxPathWeightBruteForce(triangle) {
  if (triangle.length === 0) {
    return 0;
  }
  return walk(triangle, 0, 0);
}

function walk(triangle, row, col) {
  const value = triangle[row][col];
  if (row === triangle.length - 1) {
    return value;
  }
  return value + Math.max(walk(triangle, row + 1, col), walk(triangle, row + 1, col + 1));
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

// Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced.
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function runTests() {
  const triangles = [
    [[1], [2, 3], [1, 5, 1]],                                  // 1 -> 3 -> 5
    [],
    [[7]],
    [[-1], [-2, -3]],                                          // all negative: least bad path
    [[3], [7, 4], [2, 4, 6], [8, 5, 9, 3]],                    // 3 + 7 + 4 + 9
    [[1], [1, 1], [1, 1, 1]],
    [[5], [-10, 1], [-10, -10, 2]],                            // 5 + 1 + 2, greedy right works here
    [[1], [10, 2], [1, 1, 100]],                               // greedy would take 10; the right branch wins via 100
  ];
  const expecteds = [9, 0, 7, -3, 23, 3, 8, 103];
  let number = 0;
  for (let i = 0; i < triangles.length; i++) {
    number++;
    const snapshot = triangles[i].map((row) => row.slice());
    const result = maxPathWeight(triangles[i]);
    const ok = result === expecteds[i] && deepEqual(triangles[i], snapshot);
    check(number, ok, `${JSON.stringify(triangles[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const rng = new SeededRandom(31);
  const bad = [];
  for (let round = 0; round < 300; round++) {
    const triangle = new Array(rng.nextInt(8));
    for (let r = 0; r < triangle.length; r++) {
      triangle[r] = new Array(r + 1);
      for (let c = 0; c <= r; c++) {
        triangle[r][c] = rng.nextInt(19) - 9;
      }
    }
    if (maxPathWeight(triangle) !== maxPathWeightBruteForce(triangle)) {
      bad.push(JSON.stringify(triangle));
    }
  }
  check(number, bad.length === 0,
    `300 seeded random triangles match the path-enumeration oracle | Bad: [${bad.slice(0, 1).join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
