/*
 * This problem was asked by Pivotal.
 *
 * Write an algorithm that finds the total number of set bits in all integers
 * between 1 and N
 */

"use strict";

/** Number of bits needed to represent a non-negative BigInt (0 for zero), like Java's BigInteger.bitLength(). */
function bitLength(n) {
  return n === 0n ? 0 : n.toString(2).length;
}

/**
 * Counts bit by bit instead of integer by integer. Bit i of the numbers 0, 1, 2, ... is a repeating pattern of
 * 2^i zeros followed by 2^i ones (period 2^(i+1)). Among the n + 1 numbers 0..n:
 * - each COMPLETE period contributes 2^i ones;
 * - the final partial period of r = (n + 1) mod 2^(i+1) numbers contributes max(0, r - 2^i) ones (its
 *   first 2^i are zeros).
 * Summing over every bit position up to the highest set bit of n gives the total. Zero has no set bits, so
 * 0..n and 1..n agree.
 *
 * N = 0 gives 0; a negative N throws a RangeError. The total grows like N * log2(N) / 2, which overflows a
 * long for N close to 2^63, so a BigInt N returns a BigInt total and may be arbitrarily large.
 *
 * A Number N (a non-negative safe integer; the Java long overload) returns a Number, and a RangeError is
 * thrown when the total is not a safe integer (above 2^53 - 1); pass a BigInt for such values.
 *
 * Time Complexity: O(log N) big-integer steps
 * Space Complexity: O(1)
 */
function countSetBitsUpTo(n) {
  if (typeof n === "number") {
    if (!Number.isSafeInteger(n)) {
      throw new RangeError("N must be a safe integer");
    }
    const total = countSetBitsUpTo(BigInt(n));
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new RangeError("the total does not fit in a safe integer");
    }
    return Number(total);
  }
  if (n < 0n) {
    throw new RangeError("N must not be negative");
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
 * Independent oracle for huge N (BigInt). With 2^k <= n < 2^(k+1): the numbers below 2^k hold k * 2^(k-1) set
 * bits in total, the numbers 2^k..n each carry the top bit (n - 2^k + 1 of them), and the rest of their bits are
 * those of 0..(n - 2^k).
 *
 * Time Complexity: O(log N) recursion levels, one per set bit of N
 * Space Complexity: O(log N)
 */
function countSetBitsByRecurrence(n) {
  if (n === 0n) {
    return 0n;
  }
  const k = bitLength(n) - 1;
  const power = 1n << BigInt(k);
  return BigInt(k) * (power >> 1n) + (n - power + 1n) + countSetBitsByRecurrence(n - power);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True when fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** Number of 1-bits in a non-negative safe integer below 2^31 (Java Long.bitCount for the tested range). */
function bitCount(n) {
  let count = 0;
  while (n !== 0) {
    n &= n - 1;
    count++;
  }
  return count;
}

function runTests() {
  const testCases = [
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 4],
    [4, 5],
    [7, 12],
    [8, 13],
    [10, 17],
    [15, 32],
    [16, 33],
  ];
  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = countSetBitsUpTo(testCase[0]);
    check(number, result === testCase[1], `N=${testCase[0]} | Expected: ${testCase[1]}, Got: ${result}`);
  }

  number++;
  let running = 0;
  const bad = [];
  for (let n = 0; n < 70000; n++) {
    running += bitCount(n);
    if (countSetBitsUpTo(n) !== running) {
      bad.push(n);
    }
  }
  check(
    number,
    bad.length === 0,
    `every N from 0 to 69999 equals the running total of Long.bitCount(i) | Bad: [${bad.slice(0, 3).join(", ")}]`
  );

  number++;
  const two = 2n;
  const huge = [
    two ** 20n - 1n,
    two ** 20n,
    two ** 40n + 12345n,
    10n ** 12n,
    10n ** 18n,
    two ** 64n - 1n,
    3n * 10n ** 30n,
  ];
  const badHuge = [];
  for (const n of huge) {
    if (countSetBitsUpTo(n) !== countSetBitsByRecurrence(n)) {
      badHuge.push(n);
    }
  }
  check(number, badHuge.length === 0, `huge N (up to 3 * 10^30) matches the independent recurrence | Bad: [${badHuge.join(", ")}]`);

  number++;
  let ok = true;
  for (let k = 1; k < 64; k++) {
    const expected = BigInt(k) * two ** BigInt(k - 1);
    ok = (countSetBitsUpTo(two ** BigInt(k) - 1n) === expected) && ok;
  }
  check(number, ok, "for N = 2^k - 1 the total is exactly k * 2^(k-1)");

  number++;
  const threwLong = throwsError(() => countSetBitsUpTo(-1), RangeError);
  const threwBig = throwsError(() => countSetBitsUpTo(-1n), RangeError);
  check(number, threwLong && threwBig, "negative N raises RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
