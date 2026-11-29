/*
 * This problem was asked by Airbnb.
 *
 * Given a list of integers, write a function that returns the largest sum of
 * non-adjacent numbers. Numbers can be 0 or negative.
 *
 * For example, [2, 4, 6, 2, 5] should return 13, since we pick 2, 6, and 5.
 * [5, 1, 1, 5] should return 10, since we pick 5 and 5.
 *
 * Follow-up: Can you do this in O(N) time and constant space?
 *
 * Design note: picking zero numbers is a valid (empty) selection, so an
 * all-negative input returns 0 rather than the least-negative element.
 */

"use strict";

/**
 * Classic "house robber" recurrence, kept to two rolling variables instead of a dp array to satisfy the O(N)
 * time / O(1) space follow-up:
 * - incl = best sum of a selection that ends by taking the current number
 * - excl = best sum of a selection that skips the current number
 *
 * Both start at 0, which is what allows the empty selection (and thus a result of 0 for all-negative
 * inputs). The sums are JS Numbers, exact for int-range inputs unless the array has more than about
 * 4 million elements of int-max size (a RangeError is thrown if a sum would leave the safe-integer range).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function largestSumNonAdjacent(nums) {
  let incl = 0;
  let excl = 0;

  for (const num of nums) {
    const newIncl = excl + num;
    if (!Number.isSafeInteger(newIncl)) {
      throw new RangeError("sum exceeds the safe integer range");
    }
    excl = Math.max(incl, excl);
    incl = newIncl;
  }

  return Math.max(incl, excl);
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const MAX_VALUE = 2147483647;
  const inputs = [
    [2, 4, 6, 2, 5],
    [5, 1, 1, 5],
    [],
    [-1, -2, -3],           // all negative -> empty selection wins
    [0, 0, 0],
    [5],
    [3, -5, 3, -5, 3],      // negatives force skipping alternates anyway
  ];
  const expected = [13, 10, 0, 0, 0, 5, 9];

  for (let i = 0; i < inputs.length; i++) {
    const result = largestSumNonAdjacent(inputs[i]);
    check(i + 1, result === expected[i], `Input: [${inputs[i].join(", ")}] | Expected: ${expected[i]}, Got: ${result}`);
  }

  const big = largestSumNonAdjacent([MAX_VALUE, 0, MAX_VALUE]);
  check(inputs.length + 1, big === 2 * MAX_VALUE,
    `sums beyond the int range are exact | Expected: ${2 * MAX_VALUE}, Got: ${big}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
