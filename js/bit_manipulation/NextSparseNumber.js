/*
 * This problem was asked by Oracle.
 *
 * We say a number is sparse if there are no adjacent ones in its binary
 * representation. For example, 21 (10101) is sparse, but 22 (10110) is not.
 * For a given input N, find the smallest sparse number greater than or equal
 * to N.
 *
 * Do this in faster than O(N log N) time
 */

"use strict";

// Java long -> BigInt (values go up to 2^63 - 1, beyond Number's 2^53); Java BigInteger -> BigInt.

/** Bit length of a positive BigInt (BigInteger.bitLength for n > 0). */
function bitLength(n) {
  return n.toString(2).length;
}

/**
 * Find the highest pair of adjacent 1s, at bits i + 1 and i. Every number from n up to the next multiple of
 * 2^(i + 2) still contains that pair (the bits above are unchanged and the pair itself can only be cleared by
 * carrying out of bit i + 1), so nothing in that range can be sparse; jump straight to the multiple by
 * clearing all bits below i + 2 and adding 1 at bit i + 2. The carry may create a new adjacent pair higher
 * up, so repeat. Each round moves the highest violation up by at least one bit, so there are at most about
 * log2(n) rounds, each O(log n): O(log^2 n) overall, far faster than testing every number.
 *
 * A negative n throws RangeError. The argument is a BigInt holding a Java-style 64-bit long. The largest
 * sparse long is 0x5555555555555555, so for n above that the answer (2^63) does not fit and a RangeError is
 * thrown (Java: ArithmeticException); nextSparseBigInt has no such limit.
 *
 * Time Complexity: O(log^2 n)
 * Space Complexity: O(1)
 */
function nextSparse(n) {
  if (n < 0n) {
    throw new RangeError("n must be non-negative");
  }

  while (true) {
    const pair = n & (n >> 1n); // bit i is set where bits i and i + 1 are both 1
    if (pair === 0n) {
      return n;
    }
    const i = bitLength(pair) - 1; // highest such position
    const shift = BigInt(i + 2);
    const next = BigInt.asIntN(64, ((n >> shift) + 1n) << shift); // wraps like a 64-bit long
    if (next < 0n) {
      throw new RangeError("the next sparse number does not fit in a long");
    }
    n = next;
  }
}

/** The same algorithm for arbitrarily large non-negative integers. */
function nextSparseBigInt(n) {
  if (n < 0n) {
    throw new RangeError("n must be non-negative");
  }

  while (true) {
    const pair = n & (n >> 1n);
    if (pair === 0n) {
      return n;
    }
    const shift = BigInt(bitLength(pair) + 1); // highest position i is bitLength - 1, shift = i + 2
    n = ((n >> shift) + 1n) << shift;
  }
}

function isSparse(n) {
  return (n & (n >> 1n)) === 0n;
}

function isSparseBigInt(n) {
  return (n & (n >> 1n)) === 0n;
}

/** Independent oracle: test n, n + 1, ... in turn (the slow way the prompt wants to avoid). */
function nextSparseBruteForce(n) {
  while (n.toString(2).includes("11")) {
    // "11" occurs in the text of the binary form
    n++;
  }
  return n;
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
    [21n, 21n], // 10101 already sparse
    [22n, 32n], // 10110 -> next sparse is 100000
    [0n, 0n],
    [1n, 1n],
    [2n, 2n],
    [3n, 4n], // 11 -> 100
    [6n, 8n], // 110 -> 1000
    [11n, 16n], // 1011
    [12n, 16n], // 1100
    [38n, 40n], // 100110 -> 101000
    [44n, 64n], // 101100 -> 1000000 (the carry makes a new 11 on the way)
    [1n << 40n, 1n << 40n],
    [(1n << 40n) - 1n, 1n << 40n], // forty 1s
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = nextSparse(testCase[0]);
    const bigResult = nextSparseBigInt(testCase[0]);
    check(
      number,
      result === testCase[1] && isSparse(result) && bigResult === testCase[1],
      `n=${testCase[0]} | Expected: ${testCase[1]}, Got: ${result}`
    );
  }

  number++;
  const bad = [];
  for (let n = 0n; n < 40000n; n++) {
    const expected = nextSparseBruteForce(n);
    if (nextSparse(n) !== expected || nextSparseBigInt(n) !== expected) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0, `0..39999 match the incrementing oracle | Bad: ${fmt(bad.slice(0, 3))}`);

  number++;
  const big = (1n << 200n) - 1n;
  let result = nextSparseBigInt(big);
  check(
    number,
    result === 1n << 200n && isSparseBigInt(result),
    "a 200-bit input is handled instantly without scanning"
  );

  number++;
  const threw = throwsError(() => nextSparse(-1n), RangeError);
  const threwBig = throwsError(() => nextSparseBigInt(-1n), RangeError);
  check(number, threw && threwBig, "negative input raises RangeError");

  // Java-specific: the long overload stops at the largest sparse long and reports overflow beyond it.
  number++;
  const largestSparse = 0x5555555555555555n;
  const overflowed = throwsError(() => nextSparse(largestSparse + 1n), RangeError);
  const beyond = nextSparseBigInt(largestSparse + 1n);
  check(
    number,
    nextSparse(largestSparse) === largestSparse && overflowed && beyond === 1n << 63n,
    "0x5555555555555555 is its own answer; one more needs 2^63, which throws RangeError for longs"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
