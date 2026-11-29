/*
 * This problem was asked by Stripe.
 *
 * Given an integer n, return the length of the longest consecutive run of
 * 1s in its binary representation.
 *
 * For example, given 156, you should return 3
 */

"use strict";

/**
 * 156 is 10011100 in binary. The trick: `n & (n << 1)` shortens every run of 1s by one, because each 1
 * survives only if the bit to its right (after the shift) is also 1. Repeating until n is 0 therefore takes as
 * many rounds as the longest run is long, with no per-bit scanning.
 *
 * Accepts a Number (any non-negative safe integer) or a BigInt (any non-negative value, including the full
 * Java long range and beyond; this covers both Java overloads). A negative n throws a RangeError (Python
 * integers have no fixed width, so a negative number's binary form is infinite; two's complement form would
 * give a different, width-dependent answer). Numbers that fit in 31 bits use native 32-bit operators; larger
 * Numbers are handled with BigInt because JS bitwise operators on Numbers are 32-bit only.
 *
 * Time Complexity: O(L) for a longest run of length L, at most O(log n)
 * Space Complexity: O(1)
 */
function longestRunOfOnes(n) {
  if (typeof n === "bigint") {
    if (n < 0n) {
      throw new RangeError("n must be non-negative");
    }
    let rounds = 0;
    while (n !== 0n) {
      n &= n << 1n;
      rounds++;
    }
    return rounds;
  }
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new RangeError("n must be a non-negative safe integer");
  }
  if (n > 0x7fffffff) {
    return longestRunOfOnes(BigInt(n));
  }
  let rounds = 0;
  while (n !== 0) {
    n &= n << 1;
    rounds++;
  }
  return rounds;
}

/** Independent oracle: walk the bits, tracking the current and best run (n must be non-negative). */
function longestRunOfOnesByScanning(n) {
  let best = 0;
  let current = 0;
  if (typeof n === "bigint") {
    const bits = n.toString(2); // run lengths do not depend on the scan direction
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] === "1") {
        current++;
        best = Math.max(best, current);
      } else {
        current = 0;
      }
    }
    return best;
  }
  while (n !== 0) {
    if (n % 2 !== 0) {
      current++;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
    n = Math.floor(n / 2);
  }
  return best;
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

function runTests() {
  const testCases = [
    [156, 3], // 10011100
    [0, 0],
    [1, 1],
    [2, 1], // 10
    [7, 3],
    [8, 1],
    [255, 8],
    [256, 1],
    [0b1011101111, 4],
    [0b110111011111, 5],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const n = testCase[0];
    const result = longestRunOfOnes(n);
    check(
      number,
      result === testCase[1] && longestRunOfOnes(BigInt(n)) === result,
      `n=${n} (${n.toString(2)}) | Expected: ${testCase[1]}, Got: ${result}`
    );
  }

  number++;
  const hundredOnes = (1n << 100n) - 1n; // one hundred 1s
  const hundredResult = longestRunOfOnes(hundredOnes);
  check(
    number,
    hundredResult === 100 && longestRunOfOnesByScanning(hundredOnes) === 100,
    `n=2^100-1 (one hundred 1s, BigInt) | Expected: 100, Got: ${hundredResult}`
  );

  number++;
  const bad = [];
  for (let n = 0; n < 50000; n++) {
    if (
      longestRunOfOnes(n) !== longestRunOfOnesByScanning(n) ||
      longestRunOfOnes(BigInt(n)) !== longestRunOfOnesByScanning(BigInt(n))
    ) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0, `0..49999 match the bit-scanning oracle | Bad: [${bad.slice(0, 3).join(", ")}]`);

  number++;
  const threw = throwsError(() => longestRunOfOnes(-1), RangeError);
  const threwBig = throwsError(() => longestRunOfOnes(-1n), RangeError);
  check(number, threw && threwBig, "negative input raises RangeError");

  // The full 63-bit range of a Java long, where a naive 32-bit left shift would lose bits (BigInt here).
  number++;
  const longMax = (1n << 63n) - 1n;
  check(
    number,
    longestRunOfOnes(longMax) === 63 &&
      longestRunOfOnes(1n << 62n) === 1 &&
      longestRunOfOnes(longMax - (1n << 31n)) === 31,
    "Long.MAX_VALUE has a run of 63; a hole at bit 31 leaves 31"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
