/*
 * This problem was asked by Amazon.
 *
 * There exists a staircase with N steps, and you can climb up either 1 or 2
 * steps at a time. Given N, write a function that returns the number of
 * unique ways you can climb the staircase. The order of the steps matters.
 *
 * For example, if N is 4, then there are 5 unique ways:
 *
 * 1, 1, 1, 1
 * 2, 1, 1
 * 1, 2, 1
 * 1, 1, 2
 * 2, 2
 *
 * What if, instead of being able to climb 1 or 2 steps at a time, you could
 * climb any number from a set of positive integers X? For example, if
 * X = {1, 3, 5}, you could climb 1, 3, or 5 steps at a time.
 */

"use strict";

/** Exact addition: throws RangeError if the result is not a safe integer (Java: Math.addExact on long). */
function addExact(a, b) {
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) {
    throw new RangeError("integer overflow");
  }
  return sum;
}

/**
 * Base case: ways(n) = ways(n-1) + ways(n-2), i.e. Fibonacci-shaped. Kept to two rolling variables since only
 * the last two values matter.
 *
 * Results are exact integers: the answer is Fibonacci(n + 1), which stays a safe integer for n up to 77;
 * larger n throws RangeError (via addExact) instead of silently losing precision. A negative n returns 0.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function climbStairs(n) {
  if (n < 0) {
    return 0;
  }

  let prev = 1; // ways(0) = 1 (one way: take no steps)
  let curr = 0; // ways(-1) = 0
  for (let i = 0; i < n; i++) {
    const next = addExact(curr, prev);
    curr = prev;
    prev = next;
  }

  return prev;
}

/**
 * Generalized follow-up: at each point you may climb any amount in `steps` (a Set of positive
 * integers). dp[i] = sum(dp[i - s] for s in steps if i - s >= 0), with dp[0] = 1. Duplicates cannot occur
 * because steps is a set. Counts use addExact, so an overflowing count throws RangeError. A negative n
 * returns 0.
 *
 * Time Complexity: O(n * steps.size)
 * Space Complexity: O(n)
 */
function climbStairsWithSteps(n, steps) {
  if (n < 0) {
    return 0;
  }

  const dp = new Array(n + 1).fill(0);
  dp[0] = 1;

  for (let i = 1; i <= n; i++) {
    let sum = 0;
    for (const s of steps) {
      if (i - s >= 0) {
        sum = addExact(sum, dp[i - s]);
      }
    }
    dp[i] = sum;
  }

  return dp[n];
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const testCases = [
    [4, 5],
    [1, 1],
    [2, 2],
    [0, 1],
    [5, 8],
  ];
  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = climbStairs(testCase[0]);
    check(number, result === testCase[1], `N: ${testCase[0]} | Expected: ${testCase[1]}, Got: ${result}`);
  }

  // Follow-up: arbitrary step set X
  const followUpN = [4, 4, 0, 2, 6];
  const followUpSteps = [new Set([1, 2]), new Set([1, 3, 5]), new Set([1, 3, 5]), new Set([3, 5]), new Set([1, 3, 5])];
  const followUpExpected = [
    5, // same as the base problem
    3, // 1+1+1+1, 1+3, 3+1
    1,
    0, // can't reach 2 with only 3s and 5s
    8, // f(6)=f(5)+f(3)+f(1)=5+2+1=8
  ];
  for (let i = 0; i < followUpN.length; i++) {
    number++;
    const steps = followUpSteps[i];
    const result = climbStairsWithSteps(followUpN[i], steps);
    check(
      number,
      result === followUpExpected[i],
      `Follow-up ${i + 1} | N: ${followUpN[i]}, X: [${[...steps].join(", ")}] | Expected: ${followUpExpected[i]}, Got: ${result}`
    );
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
