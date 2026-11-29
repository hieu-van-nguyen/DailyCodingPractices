/*
 * This problem was asked by Stripe.
 *
 * Given an array of integers, find the first missing positive integer in
 * linear time and constant space. In other words, find the lowest positive
 * integer that does not exist in the array. The array can contain duplicates
 * and negative numbers as well.
 *
 * For example, the input [3, 4, -1, 1] should give 2. The input [1, 2, 0]
 * should give 3.
 *
 * You can modify the input array in-place.
 */

export {};

/**
 * Returns the lowest positive integer that does not occur in the array. The array is rearranged in place.
 *
 * Cyclic-sort / index-placement approach: place each value v (1 <= v <= n) at index v - 1 by
 * swapping in place, then scan for the first index whose value doesn't match index + 1. Uses no auxiliary
 * set/map, so it holds to true O(1) extra space.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) (in-place, no extra set/map)
 */
function firstMissingPositive(nums: number[]): number {
  const n = nums.length;

  let i = 0;
  while (i < n) {
    const v = nums[i];
    if (v >= 1 && v <= n && nums[v - 1] !== v) {
      const target = v - 1;
      nums[i] = nums[target];
      nums[target] = v;
    } else {
      i++;
    }
  }

  for (i = 0; i < n; i++) {
    if (nums[i] !== i + 1) {
      return i + 1;
    }
  }

  return n + 1;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const inputs: number[][] = [
    [3, 4, -1, 1],
    [1, 2, 0],
    [1, 2, 3],
    [],
    [-1, -2, -3],
    [1, 1, 2, 2], // duplicates
    [2, 2, 2, 2], // duplicates, missing 1
    [7, 8, 9, 11, 12],
  ];
  const expected = [2, 3, 4, 1, 1, 3, 1, 1];

  for (let i = 0; i < inputs.length; i++) {
    const inputCopy = inputs[i].slice();
    const result = firstMissingPositive(inputCopy);
    check(i + 1, result === expected[i], `Input: [${inputs[i].join(", ")}] | Expected: ${expected[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
