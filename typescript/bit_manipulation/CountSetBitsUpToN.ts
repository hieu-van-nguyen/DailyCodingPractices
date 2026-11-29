/*
 * This problem was asked by Pivotal.
 *
 * Write an algorithm that finds the total number of set bits in all integers
 * between 1 and N
 */

export {};

class IllegalArgumentError extends Error {}

/** Number of bits in the binary representation of a non-negative bigint (0 for zero), like BigInteger.bitLength. */
function bitLength(n: bigint): number {
  return n === 0n ? 0 : n.toString(2).length;
}

/**
 * Counts bit by bit instead of integer by integer. Bit i of the numbers 0, 1, 2, ... is a repeating pattern of
 * 2^i zeros followed by 2^i ones (period 2^(i+1)). Among the n + 1 numbers 0..n:
 * - each COMPLETE period contributes 2^i ones;
 * - the final partial period of r = (n + 1) mod 2^(i+1) numbers contributes max(0, r - 2^i) ones (its
 *   first 2^i are zeros).
 *
 * Summing over every bit position up to the highest set bit of n gives the total. Zero has no set bits, so
 * 0..n and 1..n agree.
 *
 * N = 0 gives 0; a negative N throws IllegalArgumentError. The total grows like
 * N * log2(N) / 2, which overflows a 64-bit long for N close to 2^63, so the result is a bigint and N may
 * be arbitrarily large.
 *
 * Time Complexity: O(log N) big-integer steps
 * Space Complexity: O(1)
 */
function countSetBitsUpTo(n: bigint): bigint {
  if (n < 0n) {
    throw new IllegalArgumentError("N must not be negative");
  }
  let total = 0n;
  const count = n + 1n;
  const bits = bitLength(n);
  for (let bit = 0; bit < bits; bit++) {
    const half = 1n << BigInt(bit);
    const period = half << 1n;
    const quotient = count / period;
    const remainder = count % period;
    const partial = remainder - half;
    total += quotient * half + (partial > 0n ? partial : 0n);
  }
  return total;
}

/**
 * Convenience variant for a 64-bit long N (0 to 2^63 - 1; N is a bigint). The total is returned as a
 * 64-bit value, so a RangeError is thrown when it does not fit (N above about 2^57); use
 * countSetBitsUpTo for such values. A negative N throws IllegalArgumentError.
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1)
 */
function countSetBitsUpToLong(n: bigint): bigint {
  const total = countSetBitsUpTo(n);
  if (BigInt.asIntN(64, total) !== total) {
    throw new RangeError("BigInteger out of long range");
  }
  return total;
}

/**
 * Independent oracle for huge N. With 2^k <= n < 2^(k+1): the numbers below 2^k hold k * 2^(k-1) set bits in
 * total, the numbers 2^k..n each carry the top bit (n - 2^k + 1 of them), and the rest of their bits are those
 * of 0..(n - 2^k).
 *
 * Time Complexity: O(log N) recursion levels, one per set bit of N
 * Space Complexity: O(log N)
 */
function countSetBitsByRecurrence(n: bigint): bigint {
  if (n === 0n) {
    return 0n;
  }
  const k = bitLength(n) - 1;
  const power = 1n << BigInt(k);
  return BigInt(k) * (power >> 1n) + (n - power + 1n) + countSetBitsByRecurrence(n - power);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Number of set bits of a non-negative integer below 2^53. */
function popcount(n: number): number {
  let count = 0;
  let rest = n;
  while (rest > 0) {
    count += rest % 2;
    rest = Math.floor(rest / 2);
  }
  return count;
}

function main(): void {
  const testCases: bigint[][] = [
    [0n, 0n], [1n, 1n], [2n, 2n], [3n, 4n], [4n, 5n], [7n, 12n], [8n, 13n], [10n, 17n], [15n, 32n], [16n, 33n],
  ];
  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = countSetBitsUpToLong(testCase[0]);
    check(number, result === testCase[1], `N=${testCase[0]} | Expected: ${testCase[1]}, Got: ${result}`);
  }

  number++;
  let running = 0n;
  const bad: number[] = [];
  for (let n = 0; n < 70_000; n++) {
    running += BigInt(popcount(n));
    if (countSetBitsUpToLong(BigInt(n)) !== running) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0,
    `every N from 0 to 69999 equals the running total of Long.bitCount(i) | Bad: [${bad.slice(0, 3).join(", ")}]`);

  number++;
  const two = 2n;
  const huge: bigint[] = [
    two ** 20n - 1n, two ** 20n, two ** 40n + 12345n,
    10n ** 12n, 10n ** 18n, two ** 64n - 1n,
    3n * 10n ** 30n,
  ];
  const badHuge: bigint[] = [];
  for (const n of huge) {
    if (countSetBitsUpTo(n) !== countSetBitsByRecurrence(n)) {
      badHuge.push(n);
    }
  }
  check(number, badHuge.length === 0,
    `huge N (up to 3 * 10^30) matches the independent recurrence | Bad: [${badHuge.join(", ")}]`);

  number++;
  let ok = true;
  for (let k = 1; k < 64; k++) {
    const expected = BigInt(k) * two ** BigInt(k - 1);
    ok = ok && countSetBitsUpTo(two ** BigInt(k) - 1n) === expected;
  }
  check(number, ok, "for N = 2^k - 1 the total is exactly k * 2^(k-1)");

  number++;
  let threwLong = false;
  let threwBig = false;
  try {
    countSetBitsUpToLong(-1n);
  } catch (e: unknown) {
    threwLong = e instanceof IllegalArgumentError;
  }
  try {
    countSetBitsUpTo(-1n);
  } catch (e: unknown) {
    threwBig = e instanceof IllegalArgumentError;
  }
  check(number, threwLong && threwBig, "negative N raises IllegalArgumentException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
