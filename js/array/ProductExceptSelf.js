/*
 * This problem was asked by Uber.
 *
 * Given an array of integers, return a new array such that each element at
 * index i of the new array is the product of all the numbers in the original
 * array except the one at i.
 *
 * For example, if our input was [1, 2, 3, 4, 5], the expected output would be
 * [120, 60, 40, 30, 24]. If our input was [3, 2, 1], the expected output
 * would be [2, 3, 6].
 *
 * Follow-up: what if you can't use division?
 */

"use strict";

const LONG_MIN = -(2n ** 63n);
const LONG_MAX = 2n ** 63n - 1n;

/**
 * No-division solution (the follow-up): for each index, the answer is the product of everything to its left times
 * the product of everything to its right. Build a prefix-product pass and a suffix-product pass and combine them.
 *
 * Values are signed 64-bit integers held as BigInts (an array of BigInt in, an array of BigInt out). Python
 * integers never overflow, so the products are computed exactly with BigInt and each answer is range-checked
 * against the signed 64-bit range: an answer that does not fit throws RangeError instead of silently wrapping (an
 * intermediate product that is too big does not matter when the final answer, for example one multiplied by a
 * zero, fits).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) extra (output array not counted)
 */
function productExceptSelf(nums) {
  const n = nums.length;
  const result = new Array(n);

  let prefix = 1n;
  for (let i = 0; i < n; i++) {
    result[i] = prefix;
    prefix *= nums[i];
  }

  let suffix = 1n;
  for (let i = n - 1; i >= 0; i--) {
    result[i] *= suffix;
    suffix *= nums[i];
  }

  for (let i = 0; i < n; i++) {
    if (result[i] < LONG_MIN || result[i] > LONG_MAX) {
      throw new RangeError("BigInteger out of long range");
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

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function fmt(a) {
  return `[${a.join(", ")}]`;
}

function runTests() {
  const inputs = [
    [1n, 2n, 3n, 4n, 5n],
    [3n, 2n, 1n],
    [1n, 1n],
    [0n, 4n, 3n], // single zero
    [0n, 4n, 0n], // two zeros
    [-1n, 2n, -3n], // negative numbers
  ];
  const expected = [
    [120n, 60n, 40n, 30n, 24n],
    [2n, 3n, 6n],
    [1n, 1n],
    [12n, 0n, 0n],
    [0n, 0n, 0n],
    [-6n, 3n, -2n],
  ];

  for (let i = 0; i < inputs.length; i++) {
    const result = productExceptSelf(inputs[i]);
    check(i + 1, arraysEqual(result, expected[i]), `Input: ${fmt(inputs[i])} | Expected: ${fmt(expected[i])}, Got: ${fmt(result)}`);
  }

  let number = inputs.length + 1;
  const big = 1n << 40n;
  check(
    number++,
    throwsError(() => productExceptSelf([big, big, 3n]), RangeError),
    "an answer beyond the long range throws ArithmeticException (RangeError) instead of wrapping around"
  );

  check(
    number++,
    arraysEqual(productExceptSelf([big, big, 5n, 0n, 0n]), [0n, 0n, 0n, 0n, 0n]),
    "two zeros make every answer 0 even though intermediate products exceed the long range (exact BigInt arithmetic)"
  );

  const large = [1n << 20n, 1n << 20n, 1n << 20n];
  check(
    number++,
    arraysEqual(productExceptSelf(large), [1n << 40n, 1n << 40n, 1n << 40n]),
    "large but representable answers are exact"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
