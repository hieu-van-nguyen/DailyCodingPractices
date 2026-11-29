/*
 * This problem was asked by Google.
 *
 * You are given an array of length n + 1 whose elements belong to the set
 * {1, 2, ..., n}. By the pigeonhole principle, there must be a duplicate.
 * Find it in linear time and space.
 */

"use strict";

/**
 * Returns a duplicated value, or null if no value repeats.
 *
 * The prompt allows linear space, so the direct answer is a set: the first element seen twice is a
 * duplicate. (If several values repeat, this returns the one whose second occurrence comes first.)
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function findDuplicate(nums) {
  const seen = new Set();
  for (const num of nums) {
    if (seen.has(num)) {
      return num;
    }
    seen.add(num);
  }
  return null;
}

/**
 * Bonus beyond what the prompt requires: O(1) space, without modifying the array. Because every value is
 * in 1..n and the array has n + 1 slots, treating nums[i] as a "next pointer" from index i gives a
 * functional graph that must contain a cycle, and the cycle's entry point is a duplicated value (two
 * different indices point into it). Floyd's tortoise-and-hare finds that entry point.
 *
 * The array must be non-empty with every value in 1..n (a RangeError is thrown for an empty array or an
 * out-of-range value, matching Java's ArrayIndexOutOfBoundsException).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function findDuplicateConstantSpace(nums) {
  const at = (index) => {
    if (!Number.isInteger(index) || index < 0 || index >= nums.length) {
      throw new RangeError(`Index ${index} out of bounds for length ${nums.length}`);
    }
    return nums[index];
  };
  let slow = at(0);
  let fast = at(0);
  while (true) {
    slow = at(slow);
    fast = at(at(fast));
    if (slow === fast) {
      break;
    }
  }

  slow = at(0);
  while (slow !== fast) {
    slow = at(slow);
    fast = at(fast);
  }
  return slow;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function fmt(array) {
  return "[" + array.join(", ") + "]";
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function count(nums, value) {
  let c = 0;
  for (const num of nums) {
    if (num === value) {
      c++;
    }
  }
  return c;
}

function runTests() {
  const testCases = [
    [1, 3, 4, 2, 2],
    [3, 1, 3, 4, 2],
    [1, 1],
    [2, 2, 2, 2, 2],
    [1, 2, 3, 4, 5, 6, 6],
    [4, 3, 1, 4, 2],
    [1, 4, 4, 2, 4], // a value repeated more than twice
    [2, 1, 2],
  ];

  let testNumber = 0;
  for (const nums of testCases) {
    testNumber++;
    const snapshot = nums.slice();
    const found = findDuplicate(nums);
    const foundConstant = findDuplicateConstantSpace(nums);
    const ok =
      found !== null && count(nums, found) > 1 && count(nums, foundConstant) > 1 && arraysEqual(nums, snapshot);
    check(
      testNumber,
      ok,
      `nums=${fmt(nums)} | set: ${found}, Floyd: ${foundConstant} (each must occur at least twice)`,
    );
  }

  testNumber++;
  const nums = [5, 3, 1, 4, 2, 3];
  const viaSet = findDuplicate(nums);
  check(
    testNumber,
    viaSet !== null && viaSet === 3 && findDuplicateConstantSpace(nums) === 3,
    "single duplicate: both methods return 3",
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
