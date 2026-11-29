/*
 * This problem was asked by Pinterest.
 *
 * Given an integer list where each number represents the number of hops
 * you can make, determine whether you can reach to the last index starting
 * at index 0.
 *
 * For example, [2, 0, 1, 0] returns True while [1, 1, 0, 1] returns False
 *
 * This problem was asked by Google.
 *
 * You are given an array of nonnegative integers. Let's say you start at
 * the beginning of the array and are trying to advance to the end. You can
 * advance at most, the number of steps that you're currently on. Determine
 * whether you can get to the end of the array.
 *
 * For example, given the array [1, 3, 1, 2, 0, 1], we can go from indices
 * 0 -> 1 -> 3 -> 5, so return true.
 *
 * Given the array [1, 2, 1, 0, 0], we can't reach the end, so return false
 * (Same problem; "at most" is covered because the greedy tracks the
 * farthest reachable index, and any shorter hop lands on a smaller index
 * already counted.)
 */

export {};

/**
 * Greedy: track `farthest`, the furthest index reachable from any index visited so far. If the scan
 * ever arrives at an index beyond `farthest`, that index is unreachable (everything before it ran out
 * of hops), so the end is unreachable too. Reaching or passing the last index means success. Arrays of
 * length 0 or 1 are trivially "at the end" and return true.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function canReachEnd(nums: number[]): boolean {
  if (nums.length <= 1) {
    return true;
  }

  const last = nums.length - 1;
  let farthest = 0; // i + nums[i] stays far below 2^53, so number is safe (no 32-bit wrap as in Java's int)
  for (let i = 0; i < nums.length; i++) {
    if (i > farthest) {
      return false;
    }
    farthest = Math.max(farthest, i + nums[i]);
    if (farthest >= last) {
      return true;
    }
  }
  return false;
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
    [2, 0, 1, 0],
    [1, 1, 0, 1],
    [0], // already at the last index
    [],
    [3, 2, 1, 0, 4], // every path stalls at the 0
    [2, 3, 1, 1, 4],
    [1, 0],
    [0, 1], // stuck at index 0
    [1, 3, 1, 2, 0, 1], // 0 -> 1 -> 3 -> 5
    [1, 2, 1, 0, 0],
  ];
  const expected = [true, false, true, true, false, true, true, false, true, false];

  for (let i = 0; i < inputs.length; i++) {
    const result = canReachEnd(inputs[i]);
    check(i + 1, result === expected[i],
      `nums=[${inputs[i].join(", ")}] | Expected: ${expected[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
