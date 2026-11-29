/*
 * This problem was asked by Zillow.
 *
 * Let's define a "sevenish" number to be one which is either a power of 7,
 * or the sum of unique powers of 7. The first few sevenish numbers are 1, 7,
 * 8, 49, and so on. Create an algorithm to find the nth sevenish number
 */

"use strict";

/**
 * Sevenish numbers are exactly the numbers whose base-7 digits are all 0 or 1, and they are ordered like
 * binary numbers: choosing which powers of 7 to include is choosing a subset, and subsets of
 * {7^0, 7^1, ...} sorted by sum are in the same order as the binary numbers that mark them. So the nth
 * sevenish number is the binary representation of n reread in base 7: n = 3 is 11 in binary, which gives
 * 7 + 1 = 8; n = 4 is 100 and gives 49.
 *
 * Counting starts at 1 (the first sevenish number is 1 = 7^0). Throws RangeError for n < 1. The result is
 * a BigInt because it grows like n^2.8 (about 7^63 for a 63-bit n); n itself may be a Number (safe integer)
 * or any BigInt.
 *
 * Time Complexity: O(log n) multiplications
 * Space Complexity: O(1) extra big numbers
 */
function nthSevenish(n) {
  if (typeof n === "number") {
    if (!Number.isSafeInteger(n)) {
      throw new RangeError("n must be a safe integer (use a BigInt for larger values)");
    }
    n = BigInt(n);
  } else if (typeof n !== "bigint") {
    throw new TypeError("n must be a Number or a BigInt");
  }
  if (n < 1n) {
    throw new RangeError("n must be at least 1");
  }
  let result = 0n;
  let power = 1n;
  while (n > 0n) {
    if (n & 1n) {
      result += power;
    }
    power *= 7n;
    n >>= 1n;
  }
  return result;
}

/** Independent oracle: scan the integers and keep those whose base-7 digits are all 0 or 1. */
function sevenishNumbersBruteForce(count) {
  const found = [];
  let candidate = 0;
  while (found.length < count) {
    candidate++;
    let allZeroOrOne = true;
    for (let rest = candidate; rest > 0; rest = Math.trunc(rest / 7)) {
      if (rest % 7 > 1) {
        allZeroOrOne = false;
        break;
      }
    }
    if (allZeroOrOne) {
      found.push(candidate);
    }
  }
  return found;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  const testCases = [[1, 1], [2, 7], [3, 8], [4, 49], [5, 50], [6, 56], [7, 57], [8, 343]];
  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = nthSevenish(testCase[0]);
    check(number, result === BigInt(testCase[1]), `n=${testCase[0]} | Expected: ${testCase[1]}, Got: ${result}`);
  }

  number++;
  const expected = sevenishNumbersBruteForce(100);
  const result = [];
  for (let n = 1; n <= 100; n++) {
    const value = nthSevenish(n);
    if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new RangeError("value does not fit a safe integer");
    }
    result.push(Number(value));
  }
  let mismatch = "none";
  for (let i = 0; i < 100; i++) {
    if (result[i] !== expected[i]) {
      mismatch = `(${result[i]}, ${expected[i]})`;
      break;
    }
  }
  check(number, result.length === expected.length && result.every((v, i) => v === expected[i]), `the first 100 match a scan of the integers | First mismatch: ${mismatch}`);

  number++;
  const sixtyOnes = (7n ** 60n - 1n) / 6n;
  check(number, nthSevenish(2n ** 60n - 1n) === sixtyOnes, "n = 2^60 - 1 is the sum of the first 60 powers of 7");

  number++;
  check(number, throwsError(() => nthSevenish(0), RangeError), "n = 0 raises RangeError");

  // Java used Long.MAX_VALUE; in JS that needs a BigInt argument (a Number above 2^53 is rejected).
  number++;
  const negativeRejected = throwsError(() => nthSevenish(-5), RangeError);
  const sixtyThreeOnes = (7n ** 63n - 1n) / 6n;
  check(
    number,
    negativeRejected && nthSevenish(9223372036854775807n) === sixtyThreeOnes,
    "n = -5 is rejected; n = Long.MAX_VALUE (63 one-bits) gives the sum of the first 63 powers of 7"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
