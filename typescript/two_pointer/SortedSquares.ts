/*
 * This problem was asked by Google.
 *
 * Given a sorted list of integers, square the elements and give the output
 * in sorted order.
 *
 * For example, given [-9, -2, 0, 2, 3], return [0, 4, 4, 9, 81].
 */

export {};

/**
 * The largest square is always at one of the two ends of the sorted input (the most negative or the most
 * positive value). Keep one pointer at each end, repeatedly take the end with the larger absolute value, and
 * write its square into the output from the back toward the front. The input is not modified. Squares are
 * returned as bigints (a 32-bit int squared can exceed 2^53), so no int value overflows.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the output
 */
function sortedSquares(nums: number[]): bigint[] {
  const result: bigint[] = new Array<bigint>(nums.length).fill(0n);
  let lo = 0;
  let hi = nums.length - 1;

  for (let write = nums.length - 1; write >= 0; write--) {
    if (Math.abs(nums[lo]) > Math.abs(nums[hi])) {
      result[write] = BigInt(nums[lo]) * BigInt(nums[lo]);
      lo++;
    } else {
      result[write] = BigInt(nums[hi]) * BigInt(nums[hi]);
      hi--;
    }
  }

  return result;
}

function arraysEqual<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((v, idx) => v === b[idx]);
}

function fmt<T>(a: T[]): string {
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
  const inputs: number[][] = [[-9, -2, 0, 2, 3], [], [-5], [-3, -2, -1], [1, 2, 3], [-2, -2, 2, 2], [-7, -3, 2, 3, 11]];
  const expecteds: bigint[][] = [[0n, 4n, 4n, 9n, 81n], [], [25n], [1n, 4n, 9n], [1n, 4n, 9n], [4n, 4n, 4n, 4n], [4n, 9n, 9n, 49n, 121n]];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const result = sortedSquares(inputs[i]);
    check(testNumber, arraysEqual(result, expecteds[i]), `nums=${fmt(inputs[i])} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  testNumber++;
  const original = [-4, -1, 0, 3];
  const snapshot = original.slice();
  sortedSquares(original);
  check(testNumber, arraysEqual(original, snapshot), `input is not modified | Expected: ${fmt(snapshot)}, Got: ${fmt(original)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
