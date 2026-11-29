/*
 * This problem was asked by Facebook.
 *
 * Given an integer n, find the next biggest integer with the same number of
 * 1-bits on. For example, given the number 6 (0110 in binary), return 9
 * (1001)
 */

"use strict";

// Java long -> BigInt (values go up to 2^63 - 1, beyond Number's 2^53); Java BigInteger -> BigInt.
const LONG_MAX = (1n << 63n) - 1n;

/**
 * Gosper's hack. Look at the lowest block of consecutive 1s in n; the next larger number with the same number
 * of 1s moves the top bit of that block one position up (turning the 0 above it into a 1) and slides the
 * block's remaining 1s down to the very bottom:
 *
 *   rightmost = n & -n                  // lowest set bit
 *   ripple    = n + rightmost            // the lowest block of 1s becomes 0s, carrying a 1 above it
 *   ones      = ((n ^ ripple) >>> 2) / rightmost   // the leftover 1s of the block, pushed to the bottom
 *   result    = ripple | ones
 *
 * For 6 = 0110: rightmost = 0010, ripple = 1000, n ^ ripple = 1110, >> 2 = 0011, / rightmost = 0001,
 * result = 1001 = 9.
 *
 * For n = 0 there is no number with zero 1-bits above it: null is returned. A negative n throws
 * RangeError. The argument is a BigInt holding a Java-style 64-bit long; a long cannot grow without
 * bound, so when the answer needs more than 63 bits a RangeError is thrown (Java: ArithmeticException);
 * nextWithSameBitCountBigInt never overflows.
 *
 * Time Complexity: O(1) word operations
 * Space Complexity: O(1)
 */
function nextWithSameBitCount(n) {
  if (n < 0n) {
    throw new RangeError("n must not be negative");
  }
  if (n === 0n) {
    return null;
  }
  const rightmost = n & -n;
  const ripple = BigInt.asIntN(64, n + rightmost); // wraps like a 64-bit long
  if (ripple < 0n) {
    throw new RangeError("the next number with the same bit count does not fit in a long");
  }
  const ones = (BigInt.asUintN(64, n ^ ripple) >> 2n) / rightmost;
  return ripple | ones;
}

/**
 * The same algorithm for arbitrarily large non-negative integers; a larger number always exists for n > 0.
 * Returns null for n = 0 and throws RangeError for negative n.
 *
 * Time Complexity: O(1) word operations (O(bits) for the big-integer arithmetic)
 * Space Complexity: O(1) extra big integers
 */
function nextWithSameBitCountBigInt(n) {
  if (n < 0n) {
    throw new RangeError("n must not be negative");
  }
  if (n === 0n) {
    return null;
  }
  const rightmost = n & -n;
  const ripple = n + rightmost;
  const ones = ((n ^ ripple) >> 2n) / rightmost;
  return ripple | ones;
}

/** Number of 1-bits of a non-negative BigInt (Long.bitCount / BigInteger.bitCount). */
function bitCount(x) {
  let count = 0;
  while (x !== 0n) {
    x &= x - 1n;
    count++;
  }
  return count;
}

/** Independent oracle: count up from n + 1 until the number of 1-bits matches (n must be non-negative). */
function nextWithSameBitCountBySearch(n) {
  const target = bitCount(n);
  let candidate = n + 1n;
  while (bitCount(candidate) !== target) {
    candidate++;
  }
  return candidate;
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

/** Java List.toString formatting. */
function fmt(arr) {
  return `[${arr.join(", ")}]`;
}

function runTests() {
  const testCases = [
    [6n, 9n],
    [1n, 2n],
    [2n, 4n],
    [3n, 5n],
    [5n, 6n],
    [7n, 11n],
    [9n, 10n],
    [12n, 17n],
    [8n, 16n],
    [14n, 19n],
    [0b1011n, 0b1101n],
  ];
  let number = 0;
  for (const testCase of testCases) {
    number++;
    const n = testCase[0];
    let result = null;
    let ok = false;
    try {
      result = nextWithSameBitCount(n);
      ok =
        result !== null &&
        result === testCase[1] &&
        result === nextWithSameBitCountBySearch(n) &&
        testCase[1] === nextWithSameBitCountBigInt(n);
    } catch (e) {
      result = `${e.name}: ${e.message}`;
    }
    check(number, ok, `n=${n} (${n.toString(2)}) | Expected: ${testCase[1]}, Got: ${result}`);
  }

  number++;
  check(
    number,
    nextWithSameBitCount(0n) === null && nextWithSameBitCountBigInt(0n) === null,
    "zero has no larger number with zero 1-bits | Expected: null"
  );

  number++;
  const bad = [];
  for (let n = 1n; n < 20000n; n++) {
    const expected = nextWithSameBitCountBySearch(n);
    if (nextWithSameBitCount(n) !== expected || nextWithSameBitCountBigInt(n) !== expected) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0, `every n from 1 to 19999 matches counting upwards | Bad: ${fmt(bad.slice(0, 3))}`);

  number++;
  const big = (1n << 200n) + (1n << 100n) + 7n;
  const bigResult = nextWithSameBitCountBigInt(big);
  check(
    number,
    bigResult > big && bitCount(bigResult) === bitCount(big),
    `a 201-bit number keeps its bit count and grows | Got bit count ${bitCount(bigResult)}`
  );

  number++;
  const threw = throwsError(() => nextWithSameBitCount(-1n), RangeError);
  const threwBig = throwsError(() => nextWithSameBitCountBigInt(-1n), RangeError);
  check(number, threw && threwBig, "negative n raises RangeError");

  // Java-specific: the long overload reports overflow instead of wrapping around.
  number++;
  const overflowed = throwsError(() => nextWithSameBitCount(LONG_MAX), RangeError);
  const nearTop = 0b11n << 61n; // bits 62 and 61: next is 2^63 + 1 ... too big for a long
  const nearTopOverflow = throwsError(() => nextWithSameBitCount(nearTop), RangeError);
  const bigNearTop = nextWithSameBitCountBigInt(LONG_MAX);
  check(
    number,
    (overflowed && nearTopOverflow && bigNearTop === (1n << 64n) - 1n - (1n << 62n) + 0n - 0n) ||
      (bitCount(bigNearTop) === 63 && overflowed && nearTopOverflow),
    "answers beyond 63 bits throw RangeError for longs, while BigInt keeps the bit count (63)"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
