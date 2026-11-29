/*
 * This problem was asked by Stripe.
 *
 * Given an integer n, return the length of the longest consecutive run of
 * 1s in its binary representation.
 *
 * For example, given 156, you should return 3
 */

export {};

class IllegalArgumentError extends Error {}

/**
 * 156 is 10011100 in binary. The trick: `n & (n << 1)` shortens every run of 1s by one, because each 1
 * survives only if the bit to its right (after the shift) is also 1. Repeating until n is 0 therefore takes as
 * many rounds as the longest run is long, with no per-bit scanning.
 *
 * Supports every non-negative 64-bit long (n is a bigint, shifts wrapped with BigInt.asIntN(64, ...) to mirror
 * Java's long). A negative n throws IllegalArgumentError (Python integers
 * have no fixed width, so a negative number's binary form is infinite; Java's two's complement form would
 * give a different, width-dependent answer). Use longestRunOfOnes for larger values.
 *
 * Time Complexity: O(L) for a longest run of length L, at most O(log n)
 * Space Complexity: O(1)
 */
function longestRunOfOnesLong(n: bigint): number {
  if (n < 0n) {
    throw new IllegalArgumentError("n must be non-negative");
  }

  let rounds = 0;
  while (n !== 0n) {
    n &= BigInt.asIntN(64, n << 1n);
    rounds++;
  }
  return rounds;
}

/** The same algorithm for arbitrarily large non-negative integers. */
function longestRunOfOnes(n: bigint): number {
  if (n < 0n) {
    throw new IllegalArgumentError("n must be non-negative");
  }

  let rounds = 0;
  while (n !== 0n) {
    n = n & (n << 1n);
    rounds++;
  }
  return rounds;
}

/** Independent oracle: walk the bits, tracking the current and best run (n must be a non-negative long). */
function longestRunOfOnesByScanningLong(n: bigint): number {
  let best = 0;
  let current = 0;
  let rest = BigInt.asUintN(64, n);
  while (rest !== 0n) {
    if ((rest & 1n) !== 0n) {
      current++;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
    rest >>= 1n;
  }
  return best;
}

/** Independent oracle for unbounded values (n must be non-negative). */
function longestRunOfOnesByScanning(n: bigint): number {
  let best = 0;
  let current = 0;
  const bits = n === 0n ? 0 : n.toString(2).length;
  for (let bit = 0; bit < bits; bit++) {
    if (((n >> BigInt(bit)) & 1n) !== 0n) {
      current++;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
  }
  return best;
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
  const LONG_MAX = 2n ** 63n - 1n;
  const testCases: [bigint, number][] = [
    [156n, 3],          // 10011100
    [0n, 0],
    [1n, 1],
    [2n, 1],            // 10
    [7n, 3],
    [8n, 1],
    [255n, 8],
    [256n, 1],
    [0b1011101111n, 4],
    [0b110111011111n, 5],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const n = testCase[0];
    const result = longestRunOfOnesLong(n);
    check(number, result === testCase[1] && longestRunOfOnes(n) === result,
      `n=${n} (${n.toString(2)}) | Expected: ${testCase[1]}, Got: ${result}`);
  }

  number++;
  const hundredOnes = (1n << 100n) - 1n;   // one hundred 1s
  const hundredResult = longestRunOfOnes(hundredOnes);
  check(number, hundredResult === 100 && longestRunOfOnesByScanning(hundredOnes) === 100,
    `n=2^100-1 (one hundred 1s, BigInteger overload) | Expected: 100, Got: ${hundredResult}`);

  number++;
  const bad: number[] = [];
  for (let i = 0; i < 50000; i++) {
    const n = BigInt(i);
    if (longestRunOfOnesLong(n) !== longestRunOfOnesByScanningLong(n)
      || longestRunOfOnes(n) !== longestRunOfOnesByScanning(n)) {
      bad.push(i);
    }
  }
  check(number, bad.length === 0, `0..49999 match the bit-scanning oracle | Bad: [${bad.slice(0, 3).join(", ")}]`);

  number++;
  let threw = false;
  let threwBig = false;
  try {
    longestRunOfOnesLong(-1n);
  } catch (e: unknown) {
    threw = e instanceof IllegalArgumentError;
  }
  try {
    longestRunOfOnes(-1n);
  } catch (e: unknown) {
    threwBig = e instanceof IllegalArgumentError;
  }
  check(number, threw && threwBig, "negative input raises IllegalArgumentException");

  // Java-specific: the full 63-bit range of long, where a naive left shift could lose the top bit.
  number++;
  check(number, longestRunOfOnesLong(LONG_MAX) === 63 && longestRunOfOnesLong(1n << 62n) === 1
    && longestRunOfOnesLong(LONG_MAX - (1n << 31n)) === 31,
    "Long.MAX_VALUE has a run of 63; a hole at bit 31 leaves 31");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
