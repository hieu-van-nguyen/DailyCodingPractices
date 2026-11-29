/*
 * This problem was asked by Microsoft.
 *
 * Given a number in the form of a list of digits, return all possible
 * permutations.
 *
 * For example, given [1,2,3], return [[1,2,3],[1,3,2],[2,1,3],[2,3,1],
 * [3,1,2],[3,2,1]].
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/**
 * Backtracking: build each permutation one position at a time, at each step choosing an unused digit (tracked
 * by a `used` array rather than removing from the input, so the original order is preserved for
 * choosing digits in input order) and recursing into the remaining positions. Choosing digits in their
 * original left-to-right order at every step produces the permutations in lexicographic order for free when
 * the input itself is already sorted. An empty input yields a list holding one empty permutation.
 *
 * Time Complexity: O(n * n!) -- n! permutations, each O(n) to build
 * Space Complexity: O(n) recursion depth, plus O(n * n!) for the output
 */
function permutations(digits) {
  const result = [];
  backtrack(digits, [], new Array(digits.length).fill(false), result);
  return result;
}

function backtrack(digits, current, used, result) {
  if (current.length === digits.length) {
    result.push([...current]);
    return;
  }
  for (let i = 0; i < digits.length; i++) {
    if (!used[i]) {
      used[i] = true;
      current.push(digits[i]);
      backtrack(digits, current, used, result);
      current.pop();
      used[i] = false;
    }
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

// Java-style list formatting: [[1, 2], [3]]
function fmt(x) {
  return Array.isArray(x) ? `[${x.map(fmt).join(", ")}]` : String(x);
}

function runTests() {
  const result1 = permutations([1, 2, 3]);
  const expected1 = [
    [1, 2, 3],
    [1, 3, 2],
    [2, 1, 3],
    [2, 3, 1],
    [3, 1, 2],
    [3, 2, 1],
  ];
  check(1, isDeepStrictEqual(result1, expected1), `permutations([1,2,3]) | Expected: ${fmt(expected1)}, Got: ${fmt(result1)}`);

  const result2 = permutations([]);
  check(2, isDeepStrictEqual(result2, [[]]), `permutations([]) | Expected: [[]], Got: ${fmt(result2)}`);

  const result3 = permutations([7]);
  check(3, isDeepStrictEqual(result3, [[7]]), `permutations([7]) | Expected: [[7]], Got: ${fmt(result3)}`);

  const result4 = permutations([1, 2]);
  const expected4 = [
    [1, 2],
    [2, 1],
  ];
  check(4, isDeepStrictEqual(result4, expected4), `permutations([1,2]) | Expected: ${fmt(expected4)}, Got: ${fmt(result4)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
