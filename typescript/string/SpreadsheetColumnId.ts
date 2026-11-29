/*
 * This problem was asked by Dropbox.
 *
 * Spreadsheets often use this alphabetical encoding for its columns: "A",
 * "B", "C", ..., "AA", "AB", ..., "ZZ", "AAA", "AAB", ....
 *
 * Given a column number, return its alphabetical column id. For example,
 * given 1, return "A". Given 27, return "AA"
 */

export {};

// Java's long is a bigint here (Long.MAX_VALUE is far above 2^53).
const LONG_MAX = 9223372036854775807n;

/**
 * Bijective base 26: the digits are A..Z standing for 1..26, and there is no zero digit, which is why "Z" is
 * followed by "AA" rather than "BA". Peel off the last letter with (number - 1) % 26 and continue with
 * (number - 1) / 26; subtracting 1 first is what shifts the digit range from 1..26 to 0..25.
 *
 * Throws an Error for numbers below 1. Takes a bigint (any value up to Long.MAX_VALUE works).
 *
 * Time Complexity: O(log26 number)
 * Space Complexity: O(log26 number)
 */
function columnId(number: bigint): string {
  if (number < 1n) {
    throw new Error("column numbers start at 1");
  }

  const letters: string[] = [];
  while (number > 0n) {
    const remainder = (number - 1n) % 26n;
    number = (number - 1n) / 26n;
    letters.push(String.fromCharCode(65 + Number(remainder)));
  }
  return letters.reverse().join("");
}

/**
 * The inverse: "AA" -> 27. Used to verify the round trip. Anything other than a non-empty run of letters
 * A-Z throws an Error; a column id too large for a 64-bit long throws a RangeError.
 */
function columnNumber(column: string | null): bigint {
  if (column === null || column.length === 0) {
    throw new Error("column id must be upper-case letters");
  }
  let number = 0n;
  for (let i = 0; i < column.length; i++) {
    const letter = column.charAt(i);
    if (letter < "A" || letter > "Z") {
      throw new Error("column id must be upper-case letters");
    }
    number = number * 26n + BigInt(letter.charCodeAt(0) - 65 + 1);
    if (number > LONG_MAX) {
      throw new RangeError("long overflow");
    }
  }
  return number;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const numbers: bigint[] = [1n, 2n, 26n, 27n, 28n, 52n, 53n, 702n, 703n, 704n, 16384n]; // 16384: the last column of a modern spreadsheet
  const expecteds: string[] = ["A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA", "AAB", "XFD"];

  let testNumber = 0;
  for (let i = 0; i < numbers.length; i++) {
    testNumber++;
    const result = columnId(numbers[i]);
    check(testNumber, result === expecteds[i],
      `${numbers[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const bad: number[] = [];
  for (let n = 1; n < 20000; n++) {
    if (columnNumber(columnId(BigInt(n))) !== BigInt(n)) {
      bad.push(n);
    }
  }
  check(testNumber, bad.length === 0, `round trip through columnNumber for 1..19999 | Bad: [${bad.slice(0, 3).join(", ")}]`);

  testNumber++;
  const ids: string[] = [];
  for (let n = 1; n < 1000; n++) {
    ids.push(columnId(BigInt(n)));
  }
  let ok = new Set(ids).size === ids.length;
  for (let i = 0; i + 1 < ids.length && ok; i++) {
    const a = ids[i];
    const b = ids[i + 1];
    ok = a.length < b.length || (a.length === b.length && a < b); // shorter first, then alphabetical
  }
  check(testNumber, ok, "ids are unique and ordered by (length, alphabetical)");

  for (const number of [0n, -3n]) {
    testNumber++;
    let rejected = false;
    try {
      columnId(number);
    } catch (e: unknown) {
      rejected = true;
    }
    check(testNumber, rejected, `${number} raises an Error`);
  }

  testNumber++;
  const huge = columnId(LONG_MAX);
  check(testNumber, columnNumber(huge) === LONG_MAX, `Long.MAX_VALUE round-trips (${huge})`);

  testNumber++;
  let rejected = false;
  try {
    columnNumber("aa");
  } catch (e: unknown) {
    rejected = true;
  }
  check(testNumber, rejected, "columnNumber rejects lower-case input");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
