/*
 * This problem was asked by Facebook.
 *
 * Given an array of integers, write a function to determine whether the
 * array could become non-decreasing by modifying at most 1 element.
 *
 * For example, given the array [10, 5, 7], you should return true, since
 * we can modify the 10 into a 1 to make the array non-decreasing.
 *
 * Given the array [10, 5, 1], you should return false, since we can't
 * modify any one element to get a non-decreasing array.
 */

export {};

/**
 * Scan for violations (nums[i] > nums[i + 1]). More than one violation means a single edit can't fix it. On the
 * one violation found, check whether it can be repaired by effectively lowering nums[i] (always possible, since
 * we can set it to anything, e.g. down to nums[i - 1]) or by effectively raising nums[i + 1] -- that only works if
 * nums[i - 1] <= nums[i + 1] (otherwise nums[i - 1] would still exceed the raised nums[i + 1]). If neither
 * repair direction is blocked by the array's edges, one change suffices.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function canBeNonDecreasing(nums: number[]): boolean {
  let violationIndex = -1;

  for (let i = 0; i < nums.length - 1; i++) {
    if (nums[i] > nums[i + 1]) {
      if (violationIndex !== -1) {
        return false;
      }
      violationIndex = i;
    }
  }

  if (violationIndex === -1) {
    return true;
  }

  const i = violationIndex;
  const canLowerLeft = i === 0 || nums[i - 1] <= nums[i + 1];
  const canRaiseRight = i + 2 >= nums.length || nums[i] <= nums[i + 2];

  return canLowerLeft || canRaiseRight;
}

// --- Test Suite ---

/** Java-style Arrays.toString / List.toString. */
function fmt(v: unknown): string {
  if (Array.isArray(v)) {
    return `[${v.map(fmt).join(", ")}]`;
  }
  return String(v);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const inputs: number[][] = [
    [10, 5, 7],
    [10, 5, 1],
    [1, 2, 3], // already non-decreasing
    [],
    [1],
    [4, 2, 3], // lower the 4 down to <=2
    [3, 4, 2, 3], // neither lowering the 4 nor raising the 2 repairs both neighbors
    [5, 7, 1, 8], // raise the 1 up to between 7 and 8
  ];
  const expected: boolean[] = [true, false, true, true, true, true, false, true];

  for (let i = 0; i < inputs.length; i++) {
    const result = canBeNonDecreasing(inputs[i]);
    check(
      i + 1,
      result === expected[i],
      `nums=${fmt(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`,
    );
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
