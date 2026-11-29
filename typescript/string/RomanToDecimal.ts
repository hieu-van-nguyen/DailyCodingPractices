/*
 * This problem was asked by Facebook.
 *
 * Given a number in Roman numeral format, convert it to decimal.
 *
 * The values of Roman numerals are as follows:
 *
 * {
 *     'M': 1000,
 *     'D': 500,
 *     'C': 100,
 *     'L': 50,
 *     'X': 10,
 *     'V': 5,
 *     'I': 1
 * }
 *
 * In addition, note that the Roman numeral system uses subtractive notation
 * for numbers such as IV and XL.
 *
 * For the input XIV, for instance, you should return 14
 */

export {};

const ROMAN_VALUES: ReadonlyMap<string, number> = new Map<string, number>([
  ["M", 1000],
  ["D", 500],
  ["C", 100],
  ["L", 50],
  ["X", 10],
  ["V", 5],
  ["I", 1],
]);

/**
 * Scan from the right, remembering the largest symbol value seen so far. A symbol smaller than that value is
 * subtracted (the subtractive notation: IV = 5 - 1, XC = 100 - 10); otherwise it is added. Going right to
 * left means everything to the right is already known, so a single pass suffices.
 *
 * Only the seven symbols are checked: the result for non-canonical numerals like "IIII" or "VX" is
 * whatever the rule above yields, and the function does not verify that the input is a properly formed
 * numeral. Lower-case or unknown characters, and the empty string (or null), throw an Error. The total is
 * a JS number (Java used long); every value here stays far below 2^53, so even absurdly long numerals
 * cannot overflow.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function romanToDecimal(numeral: string | null): number {
  if (numeral === null || numeral === undefined || numeral.length === 0) {
    throw new Error("numeral must not be empty");
  }

  let total = 0;
  let previous = 0;
  for (let i = numeral.length - 1; i >= 0; i--) {
    const symbol = numeral.charAt(i);
    const value = ROMAN_VALUES.get(symbol);
    if (value === undefined) {
      throw new Error(`invalid Roman numeral symbol '${symbol}'`);
    }
    total += value >= previous ? value : -value;
    previous = Math.max(previous, value);
  }
  return total;
}

/** Independent encoder (greedy over the standard value table) used by the round-trip test. */
function decimalToRoman(number: number): string {
  const values = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  const symbols = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"];
  let sb = "";
  for (let i = 0; i < values.length; i++) {
    const count = Math.trunc(number / values[i]);
    number %= values[i];
    sb += symbols[i].repeat(count);
  }
  return sb;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function throwsIllegalArgument(text: string | null): boolean {
  try {
    romanToDecimal(text);
    return false;
  } catch (e: unknown) {
    return e instanceof Error;
  }
}

function main(): void {
  const numerals = ["XIV", "I", "III", "IV", "IX", "LVIII", "XL", "XC", "CD", "CM", "MCMXCIV", "MMXXVI", "MMMCMXCIX"];
  const expecteds = [14, 1, 3, 4, 9, 58, 40, 90, 400, 900, 1994, 2026, 3999];

  let testNumber = 0;
  for (let i = 0; i < numerals.length; i++) {
    testNumber++;
    const result = romanToDecimal(numerals[i]);
    check(testNumber, result === expecteds[i], `${numerals[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const bad: number[] = [];
  for (let n = 1; n < 4000; n++) {
    if (romanToDecimal(decimalToRoman(n)) !== n) {
      bad.push(n);
    }
  }
  check(
    testNumber,
    bad.length === 0,
    `round trip for every number 1..3999 | Bad: [${bad.slice(0, Math.min(3, bad.length)).join(", ")}]`,
  );

  const invalid = ["", "ABC", "xiv"];
  for (const text of invalid) {
    testNumber++;
    check(testNumber, throwsIllegalArgument(text), `'${text}' raises IllegalArgumentException`);
  }

  testNumber++;
  check(testNumber, throwsIllegalArgument(null), "null raises IllegalArgumentException");

  testNumber++;
  check(
    testNumber,
    romanToDecimal("IIII") === 4 && romanToDecimal("VX") === 5,
    "non-canonical numerals are not rejected: IIII = 4, VX = 5 (the single right-to-left rule)",
  );

  testNumber++;
  const big = romanToDecimal("M".repeat(3_000_000));
  check(testNumber, big === 3_000_000_000, "3,000,000 M's = 3000000000 (the total does not overflow an int)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
