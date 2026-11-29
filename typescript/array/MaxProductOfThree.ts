/*
 * This problem was asked by Facebook.
 *
 * Given a list of integers, return the largest product that can be made
 * by multiplying any three integers.
 *
 * For example, if the list is [-10, -10, 5, 2], we should return 500,
 * since that's -10 * -10 * 5.
 *
 * You can assume the list has at least three integers.
 */

export {};

class IndexOutOfBoundsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IndexOutOfBoundsError";
  }
}

/**
 * The maximum product of three numbers is either the product of the three largest values, or the product of
 * the two smallest (most negative, so their product is a large positive) values times the single largest
 * value. Sorting makes both candidates O(1) to read off the ends of the array.
 *
 * The input is not modified (a sorted copy is used). The result is a `bigint` because the
 * product of three 32-bit ints can exceed 2^53 (Python's int is arbitrary precision). Fewer than three numbers
 * violates the precondition and throws `IndexOutOfBoundsError` (the Python version fails with an
 * IndexError).
 *
 * Time Complexity: O(n log n), dominated by the sort
 * Space Complexity: O(n) for the sorted copy (O(log n) if sorting in place)
 */
function maxProductOfThree(nums: readonly number[]): bigint {
  if (nums.length < 3) {
    throw new IndexOutOfBoundsError(`need at least three numbers, got ${nums.length}`);
  }
  const sorted = nums.slice().sort((a, b) => a - b);
  const n = sorted.length;
  const threeLargest = product(sorted[n - 1], sorted[n - 2], sorted[n - 3]);
  const twoSmallestAndLargest = product(sorted[0], sorted[1], sorted[n - 1]);
  return threeLargest > twoSmallestAndLargest ? threeLargest : twoSmallestAndLargest;
}

function product(a: number, b: number, c: number): bigint {
  return BigInt(a) * BigInt(b) * BigInt(c);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(arr: readonly unknown[]): string {
  return `[${arr.join(", ")}]`;
}

function sameArray(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  const inputs: number[][] = [
    [-10, -10, 5, 2],
    [1, 2, 3],
    [1, 2, 3, 4],
    [-1, -2, -3], // all negative -- forced to take the least-negative product
    [-5, -6, 1, 2, 3], // -5 * -6 * 3
    [0, 0, 2, 3],
  ];
  const expected: bigint[] = [500n, 6n, 24n, -6n, 90n, 0n];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const result = maxProductOfThree(inputs[i]);
    check(testNumber, result === expected[i], `nums=${fmt(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  // Extra checks (not in the Python suite): product larger than a long, and the precondition.
  const INT_MAX = 2147483647;
  testNumber++;
  const huge = maxProductOfThree([INT_MAX, INT_MAX, INT_MAX]);
  const hugeExpected = BigInt(INT_MAX) ** 3n;
  // bitLength of a positive bigint = length of its binary representation
  check(testNumber, huge === hugeExpected && huge.toString(2).length > 63,
    `products beyond the range of a long are computed exactly | Got: ${huge}`);

  testNumber++;
  const original = [3, -1, 2, -4];
  maxProductOfThree(original);
  check(testNumber, sameArray(original, [3, -1, 2, -4]), "the input is not reordered");

  testNumber++;
  try {
    maxProductOfThree([1, 2]);
    check(testNumber, false, "fewer than three numbers | Expected: IndexOutOfBoundsError");
  } catch (e: unknown) {
    check(testNumber, e instanceof IndexOutOfBoundsError, "fewer than three numbers raise IndexOutOfBoundsError");
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
