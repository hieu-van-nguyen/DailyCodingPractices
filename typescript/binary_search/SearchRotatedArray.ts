/*
 * This problem was asked by Amazon.
 *
 * An sorted array of integers was rotated an unknown number of times.
 *
 * Given such an array, find the index of the element in the array in
 * faster than linear time. If the element doesn't exist in the array,
 * return null.
 *
 * For example, given the array [13, 18, 25, 2, 8, 10] and the element 8,
 * return 4 (the index of 8 in the array).
 *
 * You can assume all the integers in the array are unique.
 */

export {};

/**
 * Modified binary search: at each step, at least one half of [lo, mid] / [mid, hi] is guaranteed to be
 * normally sorted (since the array is just one sorted array rotated once). Check which half is sorted via the
 * endpoints, then check whether the target falls within that sorted half's range to decide which side to
 * continue into -- same halving as plain binary search, just with an extra branch to find the sorted half
 * first.
 *
 * Returns the index of the target, or `null` if it is not present (including
 * for an empty array).
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
function searchRotated(nums: number[], target: number): number | null {
  let lo = 0;
  let hi = nums.length - 1;

  while (lo <= hi) {
    const mid = lo + Math.trunc((hi - lo) / 2);
    if (nums[mid] === target) {
      return mid;
    }

    if (nums[lo] <= nums[mid]) {
      // left half [lo, mid] is sorted
      if (nums[lo] <= target && target < nums[mid]) {
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    } else {
      // right half [mid, hi] is sorted
      if (nums[mid] < target && target <= nums[hi]) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
  }

  return null;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java-style list text: [1, 2, 3]. */
function fmt(values: number[]): string {
  return `[${values.join(", ")}]`;
}

function main(): void {
  const inputs: number[][] = [
    [13, 18, 25, 2, 8, 10],
    [13, 18, 25, 2, 8, 10],
    [13, 18, 25, 2, 8, 10],
    [13, 18, 25, 2, 8, 10], // 99: not present
    [1, 2, 3, 4, 5], // not rotated at all
    [1], // single element
    [], // empty array
  ];
  const targets = [8, 13, 10, 99, 4, 1, 5];
  const expecteds: (number | null)[] = [4, 0, 5, null, 3, 0, null];

  for (let i = 0; i < inputs.length; i++) {
    const result = searchRotated(inputs[i], targets[i]);
    const ok = result === expecteds[i];
    check(
      i + 1,
      ok,
      `nums=${fmt(inputs[i])}, target=${targets[i]} | Expected: ${expecteds[i]}, Got: ${result}`,
    );
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
