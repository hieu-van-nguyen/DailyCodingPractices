/*
 * This problem was asked by Amazon.
 *
 * Run-length encoding is a fast and simple method of encoding strings. The
 * basic idea is to represent repeated successive characters as a single
 * count and character. For example, the string "AAAABBBCCDAA" would be
 * encoded as "4A3B2C1D2A".
 *
 * Implement run-length encoding and decoding. You can assume the string to
 * be encoded have no digits and consists solely of alphabetic characters.
 * You can assume the string to be decoded is valid.
 */

"use strict";

/**
 * Single pass, tracking the current run's character and length; flush "<count><char>" to the
 * output whenever the run breaks (or at the end of the string).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function encode(s) {
  if (s.length === 0) {
    return "";
  }

  const parts = [];
  let current = s[0];
  let count = 1;

  for (let i = 1; i < s.length; i++) {
    const c = s[i];
    if (c === current) {
      count++;
    } else {
      parts.push(String(count), current);
      current = c;
      count = 1;
    }
  }

  parts.push(String(count), current);
  return parts.join("");
}

const INT_MAX = 2147483647;

/**
 * Single pass, accumulating consecutive digit characters into a (possibly multi-digit) count before reading
 * the single letter that terminates the run and repeating it that many times. A count that does not fit a
 * 32-bit int (the decoded text could not exist anyway) throws RangeError. Digits are the ASCII digits 0-9.
 *
 * Time Complexity: O(n) where n is the length of the decoded output
 * Space Complexity: O(n)
 */
function decode(s) {
  const parts = [];
  let count = 0;

  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c >= "0" && c <= "9") {
      const next = count * 10 + (c.charCodeAt(0) - 48);
      if (next > INT_MAX) {
        throw new RangeError("run length too large");
      }
      count = next;
    } else {
      parts.push(c.repeat(count));
      count = 0;
    }
  }

  return parts.join("");
}

// --- Test Suite ---

// Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced.
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }
  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function runTests() {
  const encodeCases = [
    ["AAAABBBCCDAA", "4A3B2C1D2A"],
    ["", ""],
    ["A", "1A"],
    ["ABCD", "1A1B1C1D"],
    ["AAAAAAAAAAAA", "12A"], // 12 As -- exercises multi-digit counts
  ];

  let testNumber = 0;
  for (const c of encodeCases) {
    testNumber++;
    const result = encode(c[0]);
    check(testNumber, result === c[1], `Encode | Input: '${c[0]}' | Expected: '${c[1]}', Got: '${result}'`);
  }

  const decodeCases = [
    ["4A3B2C1D2A", "AAAABBBCCDAA"],
    ["", ""],
    ["1A", "A"],
    ["1A1B1C1D", "ABCD"],
    ["12A", "AAAAAAAAAAAA"], // multi-digit count must be accumulated, not just the last digit
  ];

  for (const c of decodeCases) {
    testNumber++;
    const result = decode(c[0]);
    check(testNumber, result === c[1], `Decode | Input: '${c[0]}' | Expected: '${c[1]}', Got: '${result}'`);
  }

  testNumber++;
  const rng = new SeededRandom(88);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const sb = [];
    const length = rng.nextInt(40);
    for (let i = 0; i < length; i++) {
      sb.push(String.fromCharCode(65 + rng.nextInt(3)));
    }
    const text = sb.join("");
    if (decode(encode(text)) !== text) {
      bad++;
    }
  }
  check(testNumber, bad === 0, `2000 seeded random strings survive decode(encode(s)) | Bad: ${bad}`);

  testNumber++;
  const run = "Z".repeat(100000) + "Y";
  check(testNumber, encode(run) === "100000Z1Y" && decode("100000Z1Y") === run,
    "a run of 100000 characters round-trips (multi-digit count)");

  testNumber++;
  check(testNumber, throwsError(() => decode("99999999999A"), RangeError),
    "a run length beyond an int throws IllegalArgumentException (RangeError)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
