/*
 * This problem was asked by Grammarly.
 *
 * Soundex is an algorithm used to categorize phonetically, such that two names
 * that sound alike but are spelled differently have the same representation.
 *
 * Soundex maps every name to a string consisting of one letter and three
 * numbers, like M460.
 *
 * One version of the algorithm is as follows:
 *
 * 1. Remove consecutive consonants with the same sound (for example, change ck
 *    -> c).
 * 2. Keep the first letter. The remaining steps only apply to the rest of the
 *    string.
 * 3. Remove all vowels, including y, w, and h.
 * 4. Replace all consonants with the following digits:
 *    - b, f, p, v -> 1
 *    - c, g, j, k, q, s, x, z -> 2
 *    - d, t -> 3
 *    - l -> 4
 *    - m, n -> 5
 *    - r -> 6
 * 5. If you don't have three numbers yet, append zeros until you do. Keep the
 *    first three numbers.
 *
 * Using this scheme, Jackson and Jaxen both map to J250.
 *
 * Implement Soundex
 */

"use strict";

/** CODES[x - 'a'] is the digit of consonant x, or "" for vowels, y, w and h. */
const CODES = new Array(26).fill("");
{
  const groups = ["bfpv", "cgjkqsxz", "dt", "l", "mn", "r"];
  for (let d = 0; d < groups.length; d++) {
    for (const letter of groups[d]) {
      CODES[letter.charCodeAt(0) - 97] = String(d + 1);
    }
  }
}

function codeOf(letter) {
  return CODES[letter.charCodeAt(0) - 97];
}

function isAsciiLetter(c) {
  return c >= "a" && c <= "z";
}

function lettersOf(name) {
  if (name === null || name === undefined) {
    throw new RangeError("the name must contain at least one letter");
  }
  let letters = "";
  for (const c of name.toLowerCase()) {
    if (isAsciiLetter(c)) {
      letters += c;
    }
  }
  return letters;
}

/**
 * Follows the prompt's steps literally.
 * 1. Collapse each run of ADJACENT consonants that share a digit (c, k and s in "Jackson" all sound alike)
 *    into its first letter. This happens on the original spelling, so a vowel, y, w or h between two
 *    same-sounding consonants keeps them apart (they are not consecutive).
 * 2. Keep the first letter, upper-cased.
 * 3. Drop the vowels and y, w, h from the rest.
 * 4. Turn the remaining consonants into digits.
 * 5. Pad with zeros (or cut) to exactly three digits.
 * Case and any non-letters (spaces, apostrophes, hyphens; accents are NOT transliterated: they are simply
 * skipped) are ignored. A name with no letters (or null) throws RangeError.
 *
 * This is the prompt's variant. The classic NARA/Knuth rules differ in small ways (for example h and w do
 * not separate same-sounding consonants there), so "Ashcraft" is A226 here, and A261 in the classic version.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function soundex(name) {
  const letters = lettersOf(name);
  if (letters.length === 0) {
    throw new RangeError("the name must contain at least one letter");
  }
  const collapsed = [letters.charAt(0)];
  for (let i = 1; i < letters.length; i++) {
    const letter = letters.charAt(i);
    const previous = collapsed[collapsed.length - 1];
    if (codeOf(letter) !== "" && codeOf(previous) !== "" && codeOf(letter) === codeOf(previous)) {
      continue;
    }
    collapsed.push(letter);
  }
  let digits = "";
  for (let i = 1; i < collapsed.length; i++) {
    digits += codeOf(collapsed[i]);
  }
  const padded = digits + "000";
  return collapsed[0].toUpperCase() + padded.substring(0, 3);
}

/**
 * Independent oracle: one left-to-right pass over the letters that keeps the "digit of the previous letter"
 * in a variable instead of building intermediate lists, written differently from soundex.
 */
function soundexByScanning(name) {
  if (name === null || name === undefined) {
    throw new RangeError("no letters");
  }
  let first = "";
  let output = "";
  let previousDigit = "";
  for (const c of name.toLowerCase()) {
    if (!isAsciiLetter(c)) {
      continue;
    }
    const digit = codeOf(c); // "" for vowels, y, w, h
    if (first === "") {
      first = c.toUpperCase();
      previousDigit = digit;
      continue;
    }
    if (digit !== "" && digit !== previousDigit) {
      output += digit;
    }
    previousDigit = digit;
  }
  if (first === "") {
    throw new RangeError("no letters");
  }
  return first + (output + "000").substring(0, 3);
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class Random {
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

function runTests() {
  check(1, soundex("Jackson") === "J250" && soundex("Jaxen") === "J250",
    `prompt example: Jackson and Jaxen both map to J250 | Got: ${soundex("Jackson")}, ${soundex("Jaxen")}`);

  const cases = [
    ["Robert", "R163"], ["Rupert", "R163"], ["Rubin", "R150"], ["Tymczak", "T522"], ["Pfister", "P236"],
    ["Lee", "L000"], ["A", "A000"], ["Smith", "S530"], ["Smythe", "S530"], ["Ashcraft", "A226"],
    ["Honeyman", "H555"], ["Washington", "W252"], ["Lloyd", "L300"], ["Gutierrez", "G362"],
  ];
  let testNumber = 1;
  for (const c of cases) {
    testNumber++;
    const result = soundex(c[0]);
    check(testNumber, result === c[1] && result === soundexByScanning(c[0]),
      `${c[0]} | Expected: ${c[1]}, Got: ${result}, scanning: ${soundexByScanning(c[0])}`);
  }

  testNumber++;
  check(testNumber, soundex("JACKSON") === soundex("jackson") && soundex("jackson") === soundex("  Jack-son ")
    && soundex("jackson") === "J250", "case, spaces and hyphens do not matter");

  testNumber++;
  const errors = [];
  for (const bad of ["", "123", " - ", null]) {
    try {
      soundex(bad);
      errors.push(bad);
    } catch (e) {
      if (!(e instanceof RangeError)) {
        errors.push(bad);
      }
    }
  }
  check(testNumber, errors.length === 0,
    `a name with no letters (or null) raises RangeError | Accepted: [${errors.join(", ")}]`);

  testNumber++;
  const rng = new Random(156);
  const badNames = [];
  let onlyFourChars = true;
  for (let round = 0; round < 3000; round++) {
    let name = "";
    const length = 1 + rng.nextInt(10);
    for (let i = 0; i < length; i++) {
      name += String.fromCharCode(97 + rng.nextInt(26));
    }
    const result = soundex(name);
    onlyFourChars = onlyFourChars && result.length === 4;
    if (result !== soundexByScanning(name) || result.length !== 4 || !/^[A-Z]$/.test(result.charAt(0))
      || !/^[0-9]*$/.test(result.substring(1)) || result.charAt(0) !== name.charAt(0).toUpperCase()) {
      badNames.push(name);
    }
  }
  check(testNumber, badNames.length === 0 && onlyFourChars, "3000 seeded random names: always one letter + three digits, "
    + `first letter kept, and the two implementations agree | Bad: [${badNames.slice(0, 3).join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
