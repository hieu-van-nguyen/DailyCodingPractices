/*
 * This problem was asked by Palantir.
 *
 * Write a program that checks whether an integer is a palindrome. For
 * example, 121 is a palindrome, as well as 888. 678 is not a palindrome. Do
 * not convert the integer into a string.
 */

export {};

const LONG_MAX = 9223372036854775807n;
const LONG_MIN = -9223372036854775808n;

/**
 * Reverse only the second half of the digits and compare it with the first half. Repeatedly move the last
 * digit of n onto `reversedHalf` until reversedHalf >= n, which happens after half the digits have
 * moved; an odd digit count leaves the middle digit in reversedHalf, so drop it with / 10 before comparing.
 * Reversing just half also means there is no overflow risk with fixed-width integers (this holds for every
 * long, including Long.MAX_VALUE). Uses bigint because the tests include 64-bit extremes.
 *
 * Negative numbers are not palindromes (the minus sign has no mirror). A number ending in 0 can't be one
 * either, unless it is 0 itself.
 *
 * Time Complexity: O(log10 n)
 * Space Complexity: O(1)
 */
function isPalindromeNumber(n: bigint): boolean {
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

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** The prompt forbids converting to a string in the solution; a string oracle is fine in a test. */
function palindromeByString(n: bigint): boolean {
  const s = n.toString();
  return n >= 0n && s === s.split("").reverse().join("");
}

function main(): void {
  const inputs: bigint[] = [
    121n, 888n, 678n, 0n, 7n, 10n, 100n, 11n, 12n, 1221n, 12321n, 123321n, -121n, 1000021n,
    2147447412n, // larger than a 32-bit-safe full reversal
    1000000000000000001n,
  ];
  const expected: boolean[] = [
    true, true, false, true, true, false, false, true, false, true, true, true, false, false,
    true, true,
  ];
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = isPalindromeNumber(inputs[i]);
    check(number, result === expected[i], `n=${inputs[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  const bad: bigint[] = [];
  for (let n = -50n; n < 20000n; n++) {
    if (isPalindromeNumber(n) !== palindromeByString(n)) {
      bad.push(n);
    }
  }
  check(
    number,
    bad.length === 0,
    `every integer from -50 to 19999 matches a string-based oracle | Bad: [${bad.slice(0, 5).join(", ")}]`,
  );

  // Java-specific: fixed-width extremes must neither overflow nor misreport.
  number++;
  check(
    number,
    !isPalindromeNumber(LONG_MAX) &&
      !isPalindromeNumber(LONG_MIN) &&
      isPalindromeNumber(9_000_000_000_000_000_009n) &&
      isPalindromeNumber(9_223_372_036_302_763_229n) === palindromeByString(9_223_372_036_302_763_229n),
    "extreme long values (Long.MAX_VALUE, Long.MIN_VALUE, 19-digit palindrome) are handled without overflow",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
