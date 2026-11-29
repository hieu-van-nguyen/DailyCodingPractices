/*
 * This problem was asked by Facebook.
 *
 * Given a multiset of integers, return whether it can be partitioned into
 * two subsets whose sums are the same.
 *
 * For example, given the multiset {15, 5, 20, 10, 35, 15, 10}, it would
 * return true, since we can split it up into {15, 5, 10, 15, 10} and
 * {20, 35}, which both add up to 55.
 *
 * Given the multiset {15, 5, 20, 10, 35}, it would return false, since we
 * can't split it up into two subsets that add up to the same sum.
 */

"use strict";

/**
 * An odd total can never be split into two equal halves, so bail out
 * immediately. Otherwise this reduces to subset-sum: can some subset
 * of nums add up to exactly total / 2? (The complement subset then
 * automatically sums to the other half.) `reachable` tracks every sum
 * achievable using the elements processed so far; each number is applied to a
 * snapshot of the set, which keeps it from being counted more than once per
 * pass (0/1 knapsack style). Sums are held as Numbers (exact up to 2^53).
 *
 * Time Complexity: O(n * total_sum)
 * Space Complexity: O(total_sum)
 */
function canPartition(nums) {
  let total = 0;
  for (const num of nums) {
    total += num;
  }
  if (total % 2 !== 0) {
    return false;
  }

  const target = total / 2;
  const reachable = new Set();
  reachable.add(0);
  for (const num of nums) {
    for (const existing of Array.from(reachable)) {
      const newSum = existing + num;
      if (newSum === target) {
        return true;
      }
      if (newSum < target) {
        reachable.add(newSum);
      }
    }
  }

  return reachable.has(target);
}

// --- Test Suite ---

/** Equivalent of Java's Arrays.toString. */
function arrayToString(a) {
  return "[" + a.join(", ") + "]";
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const inputs = [
    [15, 5, 20, 10, 35, 15, 10],
    [15, 5, 20, 10, 35], // odd total (85) -- can't split evenly
    [1, 1],
    [1],
    [], // two empty subsets, both sum to 0
    [1, 5, 11, 5], // {11} and {5, 5, 1}, both sum to 11
    [1, 2, 3, 5], // total=11, odd -- can't split evenly
  ];
  const expected = [true, false, true, false, true, true, false];

  for (let i = 0; i < inputs.length; i++) {
    const result = canPartition(inputs[i]);
    check(i + 1, result === expected[i], `nums=${arrayToString(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
