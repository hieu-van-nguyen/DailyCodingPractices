/*
 * This problem was asked by Facebook.
 *
 * Given an integer n, find the next biggest integer with the same number of
 * 1-bits on. For example, given the number 6 (0110 in binary), return 9
 * (1001)
 */

export {};

class IllegalArgumentError extends Error {}
class ArithmeticError extends Error {}

/** Number of 1-bits of a non-negative bigint. */
function bitCountBig(n: bigint): number {
  let count = 0;
  for (const ch of n.toString(2)) {
    if (ch === "1") {
      count++;
    }
  }
  return count;
}

/** Number of 1-bits of a non-negative integer below 2^53. */
function bitCountNumber(n: number): number {
  let lo = n % 4294967296;
  let hi = Math.floor(n / 4294967296);
  let count = 0;
  while (lo !== 0) {
    lo &= lo - 1;
    lo >>>= 0;
    count++;
  }
  while (hi !== 0) {
    hi &= hi - 1;
    hi >>>= 0;
    count++;
  }
  return count;
}

/**
 * Gosper's hack. Look at the lowest block of consecutive 1s in n; the next larger number with the same number
 * of 1s moves the top bit of that block one position up (turning the 0 above it into a 1) and slides the
 * block's remaining 1s down to the very bottom:
 *
 *     rightmost = n & -n                  // lowest set bit
 *     ripple    = n + rightmost            // the lowest block of 1s becomes 0s, carrying a 1 above it
 *     ones      = ((n ^ ripple) >>> 2) / rightmost   // the leftover 1s of the block, pushed to the bottom
 *     result    = ripple | ones
 *
 * For 6 = 0110: rightmost = 0010, ripple = 1000, n ^ ripple = 1110, >> 2 = 0011, / rightmost = 0001,
 * result = 1001 = 9.
 *
 * For n = 0 there is no number with zero 1-bits above it: null is returned. A negative n throws
 * IllegalArgumentError. A 64-bit long cannot grow without bound (n is a bigint, wrapped with
 * BigInt.asIntN(64, ...) like Java's long), so when the answer needs more than 63
 * bits an ArithmeticError is thrown; nextWithSameBitCount never overflows.
 *
 * Time Complexity: O(1) word operations
 * Space Complexity: O(1)
 */
function nextWithSameBitCountLong(n: bigint): bigint | null {
  if (n < 0n) {
    throw new IllegalArgumentError("n must not be negative");
  }
  if (n === 0n) {
    return null;
  }
  const rightmost = BigInt.asIntN(64, n & -n);
  const ripple = BigInt.asIntN(64, n + rightmost);
  if (ripple < 0n) {
    throw new ArithmeticError("the next number with the same bit count does not fit in a long");
  }
  const ones = (BigInt.asUintN(64, n ^ ripple) >> 2n) / rightmost;
  return ripple | ones;
}

/**
 * The same algorithm for arbitrarily large non-negative integers; a larger number always exists for n > 0.
 * Returns null for n = 0 and throws IllegalArgumentError for negative n.
 *
 * Time Complexity: O(1) word operations (O(bits) for the big-integer arithmetic)
 * Space Complexity: O(1) extra big integers
 */
function nextWithSameBitCount(n: bigint): bigint | null {
  if (n < 0n) {
    throw new IllegalArgumentError("n must not be negative");
  }
  if (n === 0n) {
    return null;
  }
  const rightmost = n & -n;
  const ripple = n + rightmost;
  const ones = ((n ^ ripple) >> 2n) / rightmost;
  return ripple | ones;
}

/**
 * Independent oracle: count up from n + 1 until the number of 1-bits matches (n must be non-negative).
 * Only used for small n, so plain numbers (< 2^53) are exact here.
 */
function nextWithSameBitCountBySearch(n: number): number {
  const target = bitCountNumber(n);
  let candidate = n + 1;
  while (bitCountNumber(candidate) !== target) {
    candidate++;
  }
  return candidate;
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
  const testCases: number[][] = [[6, 9], [1, 2], [2, 4], [3, 5], [5, 6], [7, 11], [9, 10], [12, 17], [8, 16], [14, 19], [0b1011, 0b1101]];
  let number = 0;
  for (const testCase of testCases) {
    number++;
    const n = testCase[0];
    const result = nextWithSameBitCountLong(BigInt(n));
    const ok = result !== null && result === BigInt(testCase[1]) && result === BigInt(nextWithSameBitCountBySearch(n))
      && BigInt(testCase[1]) === nextWithSameBitCount(BigInt(n));
    check(number, ok, `n=${n} (${n.toString(2)}) | Expected: ${testCase[1]}, Got: ${result}`);
  }

  number++;
  check(number, nextWithSameBitCountLong(0n) === null && nextWithSameBitCount(0n) === null,
    "zero has no larger number with zero 1-bits | Expected: null");

  number++;
  const bad: number[] = [];
  for (let n = 1; n < 20_000; n++) {
    const expected = BigInt(nextWithSameBitCountBySearch(n));
    if (nextWithSameBitCountLong(BigInt(n)) !== expected || nextWithSameBitCount(BigInt(n)) !== expected) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0, `every n from 1 to 19999 matches counting upwards | Bad: [${bad.slice(0, 3).join(", ")}]`);

  number++;
  const big = 2n ** 200n + 2n ** 100n + 7n;
  const bigResult = nextWithSameBitCount(big);
  check(number, bigResult !== null && bigResult > big && bitCountBig(bigResult) === bitCountBig(big),
    `a 201-bit number keeps its bit count and grows | Got bit count ${bigResult === null ? "null" : bitCountBig(bigResult)}`);

  number++;
  let threw = false;
  let threwBig = false;
  try {
    nextWithSameBitCountLong(-1n);
  } catch (e: unknown) {
    threw = e instanceof IllegalArgumentError;
  }
  try {
    nextWithSameBitCount(-1n);
  } catch (e: unknown) {
    threwBig = e instanceof IllegalArgumentError;
  }
  check(number, threw && threwBig, "negative n raises IllegalArgumentException");

  // Java-specific: the long variant reports overflow instead of wrapping around.
  number++;
  const LONG_MAX = 2n ** 63n - 1n;
  let overflowed = false;
  try {
    nextWithSameBitCountLong(LONG_MAX);
  } catch (e: unknown) {
    overflowed = e instanceof ArithmeticError;
  }
  const nearTop = 0b11n << 61n;                     // bits 62 and 61: next is 2^63 + 1 ... too big for a long
  let nearTopOverflow = false;
  try {
    nextWithSameBitCountLong(nearTop);
  } catch (e: unknown) {
    nearTopOverflow = e instanceof ArithmeticError;
  }
  const bigNearTop = nextWithSameBitCount(LONG_MAX);
  check(number, bigNearTop !== null && (overflowed && nearTopOverflow && bigNearTop === 2n ** 64n - 1n - 2n ** 62n
    || bitCountBig(bigNearTop) === 63 && overflowed && nearTopOverflow),
    "answers beyond 63 bits throw ArithmeticException for longs, while BigInteger keeps the bit count (63)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
