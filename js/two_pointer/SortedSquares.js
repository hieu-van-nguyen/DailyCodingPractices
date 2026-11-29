/*
 * This problem was asked by Google.
 *
 * Given a sorted list of integers, square the elements and give the output
 * in sorted order.
 *
 * For example, given [-9, -2, 0, 2, 3], return [0, 4, 4, 9, 81].
 */

"use strict";

/**
 * The largest square is always at one of the two ends of the sorted input (the most negative or the most
 * positive value). Keep one pointer at each end, repeatedly take the end with the larger absolute value, and
 * write its square into the output from the back toward the front. The input is not modified. Squares are
 * returned as BigInts (Java used longs), so no 32-bit int value loses precision (squares reach 2^62).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the output
 */
function sortedSquares(nums) {
  const result = new Array(nums.length);
  let lo = 0;
  let hi = nums.length - 1;

  for (let write = nums.length - 1; write >= 0; write--) {
    if (Math.abs(nums[lo]) > Math.abs(nums[hi])) {
      result[write] = BigInt(nums[lo]) * BigInt(nums[lo]);
      lo++;
    } else {
      result[write] = BigInt(nums[hi]) * BigInt(nums[hi]);
      hi--;
    }
  }

  return result;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function toStr(a) {
  return `[${a.join(", ")}]`;
}

function runTests() {
  const inputs = [[-9, -2, 0, 2, 3], [], [-5], [-3, -2, -1], [1, 2, 3], [-2, -2, 2, 2], [-7, -3, 2, 3, 11]];
  const expecteds = [[0n, 4n, 4n, 9n, 81n], [], [25n], [1n, 4n, 9n], [1n, 4n, 9n], [4n, 4n, 4n, 4n], [4n, 9n, 9n, 49n, 121n]];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const result = sortedSquares(inputs[i]);
    check(testNumber, arraysEqual(result, expecteds[i]), `nums=${toStr(inputs[i])} | Expected: ${toStr(expecteds[i])}, Got: ${toStr(result)}`);
  }

  testNumber++;
  const original = [-4, -1, 0, 3];
  const snapshot = original.slice();
  sortedSquares(original);
  check(testNumber, arraysEqual(original, snapshot), `input is not modified | Expected: ${toStr(snapshot)}, Got: ${toStr(original)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
