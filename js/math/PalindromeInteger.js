/*
 * This problem was asked by Palantir.
 *
 * Write a program that checks whether an integer is a palindrome. For
 * example, 121 is a palindrome, as well as 888. 678 is not a palindrome. Do
 * not convert the integer into a string.
 */

"use strict";

/**
 * Reverse only the second half of the digits and compare it with the first half. Repeatedly move the last
 * digit of n onto `reversedHalf` until reversedHalf >= n, which happens after half the digits have
 * moved; an odd digit count leaves the middle digit in reversedHalf, so drop it with / 10 before comparing.
 * Reversing just half also means there is no overflow risk with fixed-width integers (this holds for every
 * 64-bit long, including Long.MAX_VALUE).
 *
 * The Java version takes a long; values beyond 2^53 are not exact as JS Numbers, so the arithmetic is done in
 * BigInt (a Number integer argument is converted to BigInt first; pass a BigInt for 64-bit values).
 *
 * Negative numbers are not palindromes (the minus sign has no mirror). A number ending in 0 can't be one
 * either, unless it is 0 itself.
 *
 * Time Complexity: O(log10 n)
 * Space Complexity: O(1)
 */
function isPalindromeNumber(n) {
  n = BigInt(n); // throws RangeError for non-integer Numbers, TypeError for unsupported types
  if (n < 0n || (n % 10n === 0n && n !== 0n)) {
    return false;
  }

  let reversedHalf = 0n;
  while (n > reversedHalf) {
    reversedHalf = reversedHalf * 10n + (n % 10n);
    n /= 10n;
  }
  return n === reversedHalf || n === reversedHalf / 10n;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** The prompt forbids converting to a string in the solution; a string oracle is fine in a test. */
function palindromeByString(n) {
  const s = n.toString();
  return n >= 0n && s === s.split("").reverse().join("");
}

function runTests() {
  const inputs = [121n, 888n, 678n, 0n, 7n, 10n, 100n, 11n, 12n, 1221n, 12321n, 123321n, -121n, 1000021n,
    2147447412n,                // larger than a 32-bit-safe full reversal
    1000000000000000001n];
  const expected = [true, true, false, true, true, false, false, true, false, true, true, true, false, false,
    true, true];
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = isPalindromeNumber(inputs[i]);
    check(number, result === expected[i], `n=${inputs[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  const bad = [];
  for (let k = -50; k < 20000; k++) {
    // Mix Number and BigInt arguments: both are accepted.
    const n = k % 2 === 0 ? k : BigInt(k);
    if (isPalindromeNumber(n) !== palindromeByString(BigInt(k))) bad.push(k);
  }
  check(number, bad.length === 0, "every integer from -50 to 19999 matches a string-based oracle | Bad: ["
    + bad.slice(0, 5).join(", ") + "]");

  // Fixed-width extremes (Long.MAX_VALUE, Long.MIN_VALUE) must neither overflow nor misreport.
  number++;
  const longMax = 2n ** 63n - 1n;
  const longMin = -(2n ** 63n);
  check(number, !isPalindromeNumber(longMax) && !isPalindromeNumber(longMin)
    && isPalindromeNumber(9000000000000000009n)
    && isPalindromeNumber(9223372036302763229n) === palindromeByString(9223372036302763229n),
    "extreme long values (Long.MAX_VALUE, Long.MIN_VALUE, 19-digit palindrome) are handled without overflow");

  if (failures > 0) process.exitCode = 1;
}

runTests();
