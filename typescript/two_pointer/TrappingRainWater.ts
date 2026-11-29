/*
 * This problem was asked by Facebook.
 *
 * You are given an array of non-negative integers that represents a
 * two-dimensional elevation map where each element is unit-width wall and
 * the integer is the height. Suppose it will rain and all spots between two
 * walls get filled up.
 *
 * Compute how many units of water remain trapped on the map in O(N) time
 * and O(1) space.
 *
 * For example, given the input [2, 1, 2], we can hold 1 unit of water in
 * the middle.
 *
 * Given the input [3, 0, 1, 3, 0, 5], we can hold 3 units in the first
 * index, 2 in the second, and 3 in the fourth index (we cannot hold 5 since
 * it would run off to the left), so we can trap 8 units of water.
 */

export {};

/**
 * Two pointers closing in from both ends, tracking the highest wall seen so far on each side. The water level
 * above any position is bounded by the shorter of (tallest wall to its left, tallest wall to its right), so
 * whichever side currently has the shorter running max is the side we can safely resolve next: that
 * position's trapped water is exactly that running max minus its own height (or zero). This avoids the O(n)
 * extra space that precomputed left-max/right-max arrays would use. The total is accumulated in a plain number
 * (Java used a long; a total of n * 2^31 stays far below 2^53 for any realistic n).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function trap(heights: number[]): number {
  if (heights.length === 0) {
    return 0;
  }

  let left = 0;
  let right = heights.length - 1;
  let leftMax = heights[left];
  let rightMax = heights[right];
  let trapped = 0;

  while (left < right) {
    if (leftMax <= rightMax) {
      left++;
      leftMax = Math.max(leftMax, heights[left]);
      trapped += leftMax - heights[left];
    } else {
      right--;
      rightMax = Math.max(rightMax, heights[right]);
      trapped += rightMax - heights[right];
    }
  }

  return trapped;
}

function fmt(a: number[]): string {
  return `[${a.join(", ")}]`;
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
    [2, 1, 2],
    [3, 0, 1, 3, 0, 5],
    [],
    [5],
    [5, 4, 3, 2, 1], // strictly decreasing, nothing trapped
    [1, 2, 3, 4, 5], // strictly increasing, nothing trapped
    [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1], // classic LeetCode example
  ];
  const expecteds: number[] = [1, 8, 0, 0, 0, 0, 6];

  for (let i = 0; i < inputs.length; i++) {
    const result = trap(inputs[i]);
    check(i + 1, result === expecteds[i], `Input: ${fmt(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
