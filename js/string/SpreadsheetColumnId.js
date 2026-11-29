/*
 * This problem was asked by Dropbox.
 *
 * Spreadsheets often use this alphabetical encoding for its columns: "A",
 * "B", "C", ..., "AA", "AB", ..., "ZZ", "AAA", "AAB", ....
 *
 * Given a column number, return its alphabetical column id. For example,
 * given 1, return "A". Given 27, return "AA"
 */

"use strict";

const LONG_MAX = 9223372036854775807n; // Java's Long.MAX_VALUE

/**
 * Bijective base 26: the digits are A..Z standing for 1..26, and there is no zero digit, which is why "Z" is
 * followed by "AA" rather than "BA". Peel off the last letter with (number - 1) % 26 and continue with
 * (number - 1) / 26; subtracting 1 first is what shifts the digit range from 1..26 to 0..25.
 *
 * Throws RangeError for numbers below 1. Takes a Number (safe integer) or a BigInt (any value up to
 * Long.MAX_VALUE = 9223372036854775807n works; BigInt is used internally because that exceeds 2^53).
 *
 * Time Complexity: O(log26 number)
 * Space Complexity: O(log26 number)
 */
function columnId(number) {
  let value;
  if (typeof number === "bigint") {
    value = number;
  } else if (Number.isSafeInteger(number)) {
    value = BigInt(number);
  } else {
    throw new RangeError("column numbers must be integers");
  }
  if (value < 1n) {
    throw new RangeError("column numbers start at 1");
  }
  if (value > LONG_MAX) {
    throw new RangeError("column number exceeds Long.MAX_VALUE");
  }

  const letters = [];
  while (value > 0n) {
    const remainder = (value - 1n) % 26n;
    value = (value - 1n) / 26n;
    letters.push(String.fromCharCode(65 + Number(remainder)));
  }
  return letters.reverse().join("");
}

/**
 * The inverse: "AA" -> 27n. Used to verify the round trip. Returns a BigInt (values can exceed 2^53).
 * Anything other than a non-empty run of letters A-Z throws RangeError; a column id too large for a
 * Java long (> Long.MAX_VALUE) throws RangeError as well.
 */
function columnNumber(column) {
  if (column === null || column === undefined || column.length === 0) {
    throw new RangeError("column id must be upper-case letters");
  }
  let number = 0n;
  for (let i = 0; i < column.length; i++) {
    const letter = column.charAt(i);
    if (letter < "A" || letter > "Z") {
      throw new RangeError("column id must be upper-case letters");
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

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function runTests() {
  const numbers = [1, 2, 26, 27, 28, 52, 53, 702, 703, 704, 16384]; // 16384: the last column of a modern spreadsheet
  const expecteds = ["A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA", "AAB", "XFD"];

  let testNumber = 0;
  for (let i = 0; i < numbers.length; i++) {
    testNumber++;
    const result = columnId(numbers[i]);
    check(testNumber, result === expecteds[i], `${numbers[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const bad = [];
  for (let n = 1; n < 20000; n++) {
    if (columnNumber(columnId(n)) !== BigInt(n)) {
      bad.push(n);
    }
  }
  check(testNumber, bad.length === 0, `round trip through columnNumber for 1..19999 | Bad: [${bad.slice(0, 3).join(", ")}]`);

  testNumber++;
  const ids = [];
  for (let n = 1; n < 1000; n++) {
    ids.push(columnId(n));
  }
  let ok = new Set(ids).size === ids.length;
  for (let i = 0; i + 1 < ids.length && ok; i++) {
    const a = ids[i];
    const b = ids[i + 1];
    ok = a.length < b.length || (a.length === b.length && a < b); // shorter first, then alphabetical
  }
  check(testNumber, ok, "ids are unique and ordered by (length, alphabetical)");

  for (const number of [0, -3]) {
    testNumber++;
    check(testNumber, throwsError(() => columnId(number), RangeError), `${number} raises RangeError`);
  }

  testNumber++;
  const huge = columnId(LONG_MAX);
  check(testNumber, columnNumber(huge) === LONG_MAX, `Long.MAX_VALUE round-trips (${huge})`);

  testNumber++;
  check(testNumber, throwsError(() => columnNumber("aa"), RangeError), "columnNumber rejects lower-case input");

  if (failures > 0) process.exitCode = 1;
}

runTests();
