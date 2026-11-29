/*
 * This problem was asked by Slack.
 *
 * You are given a string formed by concatenating several words corresponding to
 * the integers zero through nine and then anagramming.
 *
 * For example, the input could be 'niesevehrtfeev', which is an anagram of
 * 'threefiveseven'. Note that there can be multiple instances of each integer.
 *
 * Given this string, return the original integers in sorted order. In the
 * example above, this would be 357
 */

"use strict";

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** (digit, a letter that identifies it among the digits not yet removed). */
const DECODE_DIGITS = [0, 2, 4, 6, 8, 1, 3, 5, 7, 9];
const DECODE_MARKERS = ["z", "w", "u", "x", "g",     // letters unique to one word
  "o", "h", "f", "s", "i"];                           // unique once the earlier digits are gone

const A = "a".charCodeAt(0);

/**
 * Each digit is recognised by a letter that no other remaining word has: z only in zero, w only in two,
 * u only in four, x only in six, g only in eight; after those are removed: o only in one, h only in three
 * (eight is gone), f only in five (four is gone), s only in seven (six is gone) and i only in nine
 * (five, six, eight are gone). Count the identifying letter, subtract that many copies of the whole word
 * from the letter counts, and move on. Returns the digits in sorted order as a string
 * ("niesevehrtfeev" -> "357"; the empty string -> "").
 *
 * Throws RangeError if the string is null, contains anything but lower-case
 * ASCII letters, or is not an anagram of concatenated digit words (a word's letters cannot be removed, or
 * letters are left over at the end).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function originalDigits(scrambled) {
  if (typeof scrambled !== "string") {
    throw new RangeError("expected a string of lower-case letters");
  }
  const letters = new Array(26).fill(0);
  for (let i = 0; i < scrambled.length; i++) {
    const code = scrambled.charCodeAt(i);
    if (code < 97 || code > 122) {
      throw new RangeError("expected a string of lower-case letters");
    }
    letters[code - A]++;
  }
  const copies = new Array(10).fill(0);
  for (let step = 0; step < DECODE_DIGITS.length; step++) {
    const digit = DECODE_DIGITS[step];
    const times = letters[DECODE_MARKERS[step].charCodeAt(0) - A];
    copies[digit] = times;
    for (const letter of WORDS[digit]) {
      letters[letter.charCodeAt(0) - A] -= times;
      if (letters[letter.charCodeAt(0) - A] < 0) {
        throw new RangeError("not an anagram of digit words");
      }
    }
  }
  for (const count of letters) {
    if (count !== 0) {
      throw new RangeError("not an anagram of digit words");
    }
  }
  const result = [];
  for (let digit = 0; digit < 10; digit++) {
    result.push(String(digit).repeat(copies[digit]));
  }
  return result.join("");
}

/**
 * Independent oracle: exhaustive search over how many copies of each word to remove (words tried in
 * increasing digit order), with memoisation on the remaining letter counts. Returns the digit string or
 * null when no decomposition exists.
 */
function originalDigitsBySearch(scrambled) {
  const keySet = new Set();
  for (const word of WORDS) {
    for (const c of word) keySet.add(c);
  }
  for (const c of scrambled) keySet.add(c);
  const keys = Array.from(keySet).sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0));
  const start = new Array(keys.length).fill(0);
  for (const c of scrambled) {
    start[keys.indexOf(c)]++;
  }
  const wordCounts = Array.from({ length: 10 }, () => new Array(keys.length).fill(0));
  for (let d = 0; d < 10; d++) {
    for (const c of WORDS[d]) {
      wordCounts[d][keys.indexOf(c)]++;
    }
  }
  return solve(start, 0, wordCounts, new Map());
}

function solve(remaining, firstDigit, wordCounts, memo) {
  let empty = true;
  for (const count of remaining) {
    if (count !== 0) {
      empty = false;
      break;
    }
  }
  if (empty) {
    return "";
  }
  const memoKey = remaining.join(",") + "|" + firstDigit;
  if (memo.has(memoKey)) {
    return memo.get(memoKey);
  }
  let answer = null;
  for (let digit = firstDigit; digit < 10 && answer === null; digit++) {
    const after = new Array(remaining.length).fill(0);
    let possible = true;
    for (let i = 0; i < remaining.length; i++) {
      after[i] = remaining[i] - wordCounts[digit][i];
      if (after[i] < 0) {
        possible = false;
        break;
      }
    }
    if (!possible) {
      continue;
    }
    const rest = solve(after, digit, wordCounts, memo);
    if (rest !== null) {
      answer = digit + rest;
    }
  }
  memo.set(memoKey, answer);
  return answer;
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
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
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

function reverse(s) {
  return s.split("").reverse().join("");
}

function shuffledWords(rng, digits) {
  const letters = [];
  for (const d of digits) {
    for (const c of WORDS[d]) letters.push(c);
  }
  for (let i = letters.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  return letters.join("");
}

function sortedDigits(digits) {
  return digits.slice().sort((a, b) => a - b).join("");
}

function throwsRange(text) {
  return throwsError(() => originalDigits(text), RangeError);
}

function runTests() {
  let result = originalDigits("niesevehrtfeev");
  check(1, result === "357", "prompt example: 'niesevehrtfeev' | Expected: 357, Got: " + result);

  const cases = [
    ["", ""], ["zero", "0"], ["orez", "0"], ["owt", "2"], ["eno" + "owt", "12"], ["enin", "9"],
    [reverse("eightnineeight"), "889"], [reverse(WORDS.join("")), "0123456789"],
    [reverse("zeroone"), "01"], ["nnnniiee", "99"],
  ];
  let number = 1;
  for (const c of cases) {
    number++;
    result = originalDigits(c[0]);
    check(number, result === c[1] && result === originalDigitsBySearch(c[0]), "'" + c[0]
        + "' | Expected: '" + c[1] + "', Got: '" + result + "'");
  }

  number++;
  const rng = new Random(163);
  let bad = 0;
  const seen = new Set();
  for (let round = 0; round < 3000; round++) {
    const digits = [];
    const count = rng.nextInt(13);
    for (let i = 0; i < count; i++) {
      digits.push(rng.nextInt(10));
    }
    const text = shuffledWords(rng, digits);
    for (const d of digits) seen.add(d);
    if (originalDigits(text) !== sortedDigits(digits)) {
      bad++;
    }
  }
  check(number, bad === 0 && seen.size === 10, "3000 seeded random multisets of digit words, shuffled: the sorted "
      + "digits are recovered | Bad: " + bad);

  number++;
  bad = 0;
  for (let round = 0; round < 600; round++) {
    const digits = [];
    const count = 1 + rng.nextInt(4);
    for (let i = 0; i < count; i++) {
      digits.push(rng.nextInt(10));
    }
    const text = shuffledWords(rng, digits);
    if (originalDigits(text) !== originalDigitsBySearch(text)) {
      bad++;
    }
  }
  check(number, bad === 0, "600 short cases agree with the exhaustive-search decoder | Bad: " + bad);

  number++;
  const invalid = ["abc", "zer", "zeroo", "onee", "tw", "x", "ninee", "threeon", "ZERO", "ze ro", "0", "zero1"];
  const accepted = [];
  let agree = true;
  for (const text of invalid) {
    if (!throwsRange(text)) {
      accepted.push(text);
    }
    if (/^[a-z]*$/.test(text)) {
      agree = agree && originalDigitsBySearch(text) === null;
    }
  }
  check(number, accepted.length === 0 && agree, "strings that are not anagrams of digit words (or not lower-case "
      + "letters) raise IllegalArgumentException; the search oracle finds no decomposition for the "
      + "letter-only ones | Accepted: [" + accepted.join(", ") + "]");

  number++;
  // Python rejects non-string input (None, 357, ['zero']); Java's nearest equivalents are null and non-ASCII letters.
  const errors = [];
  for (const badInput of [null, "z\u00e9ro", "\u0437ero"]) {
    if (!throwsRange(badInput)) {
      errors.push(String(badInput));
    }
  }
  check(number, errors.length === 0, "null and non-ASCII input raise IllegalArgumentException | Accepted: ["
      + errors.join(", ") + "]");

  number++;
  const textParts = [];
  const expectedParts = [];
  for (let d = 0; d < 10; d++) {
    textParts.push(WORDS[d].repeat(20000));
    expectedParts.push(String(d).repeat(20000));
  }
  check(number, originalDigits(textParts.join("")) === expectedParts.join(""),
      "200000 digit words (about 750000 letters) in linear time");

  if (failures > 0) process.exitCode = 1;
}

runTests();
