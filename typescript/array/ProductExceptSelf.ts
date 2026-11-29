/*
 * This problem was asked by Uber.
 *
 * Given an array of integers, return a new array such that each element at
 * index i of the new array is the product of all the numbers in the original
 * array except the one at i.
 *
 * For example, if our input was [1, 2, 3, 4, 5], the expected output would be
 * [120, 60, 40, 30, 24]. If our input was [3, 2, 1], the expected output
 * would be [2, 3, 6].
 *
 * Follow-up: what if you can't use division?
 */

export {};

/** Throws RangeError unless x fits in a signed 64-bit long (Java's BigInteger.longValueExact). */
function longValueExact(x: bigint): bigint {
  if (BigInt.asIntN(64, x) !== x) {
    throw new RangeError("BigInteger out of long range");
  }
  return x;
}

/**
 * No-division solution (the follow-up): for each index, the answer is the product of everything to its left times
 * the product of everything to its right. Build a prefix-product pass and a suffix-product pass and combine them.
 *
 * Values are 64-bit longs, represented as bigint. Python integers never overflow, so the products are computed
 * exactly (bigint is arbitrary precision, like Java's BigInteger) and each answer is range-checked against the long
 * range: an answer that does not fit in a long throws RangeError instead of silently wrapping (an intermediate
 * product that is too big does not matter when the final answer, for example one multiplied by a zero, fits).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) extra (output array not counted)
 */
function productExceptSelf(nums: bigint[]): bigint[] {
  const n = nums.length;
  const result: bigint[] = new Array<bigint>(n);

  let prefix = 1n;
  for (let i = 0; i < n; i++) {
    result[i] = prefix;
    prefix *= nums[i];
  }

  let suffix = 1n;
  for (let i = n - 1; i >= 0; i--) {
    result[i] *= suffix;
    suffix *= nums[i];
  }

  return result.map(longValueExact);
}

// --- Test Suite ---

/** Java-style Arrays.toString. */
function fmt(v: bigint[]): string {
  return `[${v.map(String).join(", ")}]`;
}

function arraysEqual(a: bigint[], b: bigint[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const inputs: bigint[][] = [
    [1n, 2n, 3n, 4n, 5n],
    [3n, 2n, 1n],
    [1n, 1n],
    [0n, 4n, 3n], // single zero
    [0n, 4n, 0n], // two zeros
    [-1n, 2n, -3n], // negative numbers
  ];
  const expected: bigint[][] = [
    [120n, 60n, 40n, 30n, 24n],
    [2n, 3n, 6n],
    [1n, 1n],
    [12n, 0n, 0n],
    [0n, 0n, 0n],
    [-6n, 3n, -2n],
  ];

  for (let i = 0; i < inputs.length; i++) {
    const result = productExceptSelf(inputs[i]);
    check(
      i + 1,
      arraysEqual(result, expected[i]),
      `Input: ${fmt(inputs[i])} | Expected: ${fmt(expected[i])}, Got: ${fmt(result)}`,
    );
  }

  let number = inputs.length + 1;
  const big = 1n << 40n;
  let threw = false;
  try {
    productExceptSelf([big, big, 3n]);
  } catch (e: unknown) {
    threw = e instanceof RangeError;
  }
  check(number++, threw, "an answer beyond the long range throws ArithmeticException instead of wrapping around");

  check(
    number++,
    arraysEqual(productExceptSelf([big, big, 5n, 0n, 0n]), [0n, 0n, 0n, 0n, 0n]),
    "two zeros make every answer 0 even though intermediate products exceed the long range (exact BigInteger arithmetic)",
  );

  const large: bigint[] = [1n << 20n, 1n << 20n, 1n << 20n];
  check(
    number++,
    arraysEqual(productExceptSelf(large), [1n << 40n, 1n << 40n, 1n << 40n]),
    "large but representable answers are exact",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
