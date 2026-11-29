/*
 * This problem was asked by Apple.
 *
 * Gray code is a binary code where each successive value differ in only
 * one bit, as well as when wrapping around. Gray code is common in
 * hardware so that we don't see temporary spurious values during
 * transitions.
 *
 * Given a number of bits n, generate a possible gray code for it.
 *
 * For example, for n = 2, one gray code would be [00, 01, 11, 10].
 */

"use strict";

/**
 * The i-th Gray code is `i ^ (i >> 1)`: flipping the bit that changes between i and i + 1 in the binary
 * counter turns every step into a single-bit change, and the last value (100..0 -> 10..0 pattern) differs
 * from the first (0) in exactly one bit, so it wraps too.
 *
 * Returns the 2^n codes as numbers (format them with toBitStrings(codes, n) for n-bit strings).
 * n = 0 gives [0]. A negative n throws a RangeError, and so does n above 30 because the codes are kept in
 * 32-bit integer arithmetic (as in the Java int[] version).
 *
 * Time Complexity: O(2^n)
 * Space Complexity: O(2^n)
 */
function grayCode(n) {
  if (n < 0) {
    throw new RangeError("n must be non-negative");
  }
  if (n > 30) {
    throw new RangeError("n must be at most 30");
  }
  const codes = new Array(1 << n).fill(0);
  for (let i = 0; i < codes.length; i++) {
    codes[i] = i ^ (i >> 1);
  }
  return codes;
}

/** Formats each code as a zero-padded n-bit binary string (the empty string when n = 0). */
function toBitStrings(codes, n) {
  const result = new Array(codes.length);
  for (let i = 0; i < codes.length; i++) {
    result[i] = n > 0 ? codes[i].toString(2).padStart(n, "0") : "";
  }
  return result;
}

/** Number of 1-bits in a 32-bit integer. */
function bitCount(x) {
  let count = 0;
  x >>>= 0;
  while (x !== 0) {
    x &= x - 1;
    count++;
  }
  return count;
}

/** Independent check of the defining properties, including wrap-around. */
function isValidGrayCode(codes, n) {
  if (n < 0 || n > 30 || codes.length !== 1 << n) {
    return false;
  }
  const distinct = new Set(codes);
  if (distinct.size !== codes.length) {
    return false;
  }
  for (const c of codes) {
    if (c < 0 || c >= 1 << n) {
      return false;
    }
  }
  for (let i = 0; i < codes.length; i++) {
    const next = codes[(i + 1) % codes.length];
    const differingBits = bitCount(codes[i] ^ next);
    if (codes.length > 1 && differingBits !== 1) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Java Arrays.toString formatting. */
function fmt(arr) {
  return `[${arr.join(", ")}]`;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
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
  let result = toBitStrings(grayCode(2), 2);
  check(
    1,
    arraysEqual(result, ["00", "01", "11", "10"]),
    `n=2 matches the prompt | Expected: [00, 01, 11, 10], Got: ${fmt(result)}`
  );

  result = toBitStrings(grayCode(3), 3);
  const expected = ["000", "001", "011", "010", "110", "111", "101", "100"];
  check(2, arraysEqual(result, expected), `n=3 | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);

  check(3, arraysEqual(grayCode(1), [0, 1]), `n=1 | Got: ${fmt(grayCode(1))}`);
  check(4, arraysEqual(grayCode(0), [0]), `n=0 | Got: ${fmt(grayCode(0))}`);

  let ok = true;
  for (let n = 0; n <= 10; n++) {
    ok = isValidGrayCode(grayCode(n), n) && ok;
  }
  check(5, ok, "n=0..10 are valid Gray codes: all distinct, one-bit steps, wraps around");

  // The validator itself must reject a bad sequence (plain binary counting).
  check(6, !isValidGrayCode([0, 1, 2, 3], 2), "validator rejects plain binary 0,1,2,3");

  check(7, throwsError(() => grayCode(-1), RangeError), "n=-1 raises RangeError");

  // The cap mirrors the Java int[] version: the codes are 32-bit integers, so n is limited to 30.
  check(8, throwsError(() => grayCode(31), RangeError), "n=31 (beyond the 32-bit integer cap) raises RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
