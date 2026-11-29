/*
 * This problem was asked by Microsoft.
 *
 * Given a string and a pattern, find the starting indices of all
 * occurrences of the pattern in the string. For example, given the string
 * "abracadabra" and the pattern "abr", you should return [0, 7]
 *
 * This problem was asked by Dropbox.
 *
 * Implement an efficient string matching algorithm.
 *
 * That is, given a string of length N and a pattern of length k, write a
 * program that searches for the pattern in the string with less than
 * O(N * k) worst-case time complexity.
 *
 * If the pattern is found, return the start index of its location. If not,
 * return False.
 *
 * (The second prompt is the same KMP search, stopping at the first match:
 * `findFirstOccurrence`. In JavaScript "False" is expressed as null.)
 */

"use strict";

/** fail[i] = length of the longest proper prefix of pattern[0..i] that is also its suffix. */
function failureTable(pattern) {
  const fail = new Array(pattern.length).fill(0);
  let k = 0;
  for (let i = 1; i < pattern.length; i++) {
    while (k > 0 && pattern[i] !== pattern[k]) {
      k = fail[k - 1];
    }
    if (pattern[i] === pattern[k]) {
      k++;
    }
    fail[i] = k;
  }
  return fail;
}

/**
 * Knuth-Morris-Pratt. First build fail, where fail[i] is the length of the longest proper prefix of
 * pattern[0..i] that is also its suffix. While scanning the text, a mismatch falls back to fail[matched - 1]
 * instead of restarting, so no text character is examined twice. After a full match, fall back the same way
 * so overlapping occurrences are found too ("aa" occurs three times in "aaaa").
 *
 * Returns the start indices in increasing order. An empty pattern is rejected with
 * RangeError because it matches at every position and the intended answer is unclear.
 *
 * Time Complexity: O(n + m)
 * Space Complexity: O(m)
 */
function findAllOccurrences(text, pattern) {
  if (pattern.length === 0) {
    throw new RangeError("pattern must not be empty");
  }
  const fail = failureTable(pattern);
  const matches = [];
  let matched = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    while (matched > 0 && c !== pattern[matched]) {
      matched = fail[matched - 1];
    }
    if (c === pattern[matched]) {
      matched++;
    }
    if (matched === pattern.length) {
      matches.push(i - pattern.length + 1);
      matched = fail[matched - 1];
    }
  }
  return matches;
}

/**
 * The same Knuth-Morris-Pratt scan, stopping at the first full match, so the worst case stays O(N + k)
 * (never O(N * k)) and a match near the start returns without reading the rest of the text. Returns the
 * start index of the first occurrence, or null when there is none (the Python returns False; null
 * keeps index 0 distinct from "not found"). An empty pattern throws
 * RangeError, as in findAllOccurrences.
 *
 * Time Complexity: O(N + k)
 * Space Complexity: O(k)
 */
function findFirstOccurrence(text, pattern) {
  if (pattern.length === 0) {
    throw new RangeError("pattern must not be empty");
  }
  const fail = failureTable(pattern);
  let matched = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    while (matched > 0 && c !== pattern[matched]) {
      matched = fail[matched - 1];
    }
    if (c === pattern[matched]) {
      matched++;
    }
    if (matched === pattern.length) {
      return i - pattern.length + 1;
    }
  }
  return null;
}

/** Independent oracle: compare the pattern at every start position. */
function findAllOccurrencesBruteForce(text, pattern) {
  const result = [];
  for (let i = 0; i <= text.length - pattern.length; i++) {
    if (text.startsWith(pattern, i)) {
      result.push(i);
    }
  }
  return result;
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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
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

function randomString(rng, length) {
  let sb = "";
  for (let i = 0; i < length; i++) {
    sb += rng.nextBoolean() ? "a" : "b";
  }
  return sb;
}

function runTests() {
  const cases = [
    ["abracadabra", "abr"], ["abracadabra", "a"], ["aaaa", "aa"], ["abcdef", "xyz"], ["abc", "abc"],
    ["abc", "abcd"], ["", "a"], ["ababababab", "abab"], ["aabaaabaaac", "aabaaac"], ["mississippi", "issi"],
  ];
  const expecteds = [
    [0, 7], [0, 3, 5, 7, 10], [0, 1, 2],     // overlapping matches
    [], [0], [],                              // pattern longer than text
    [], [0, 2, 4, 6], [4],                    // forces KMP fallbacks
    [1, 4]];
  let number = 0;
  for (let i = 0; i < cases.length; i++) {
    number++;
    const result = findAllOccurrences(cases[i][0], cases[i][1]);
    check(number, arraysEqual(result, expecteds[i]), "text='" + cases[i][0] + "', pattern='" + cases[i][1]
        + "' | Expected: [" + expecteds[i].join(", ") + "], Got: [" + result.join(", ") + "]");
  }

  number++;
  let threw = throwsError(() => findAllOccurrences("abc", ""), RangeError);
  check(number, threw, "empty pattern raises IllegalArgumentException");

  number++;
  const rng = new Random(36);
  let bad = 0;
  for (let round = 0; round < 600; round++) {
    const text = randomString(rng, rng.nextInt(17));
    const pattern = randomString(rng, 1 + rng.nextInt(5));
    if (!arraysEqual(findAllOccurrences(text, pattern), findAllOccurrencesBruteForce(text, pattern))) {
      bad++;
    }
  }
  check(number, bad === 0, "600 seeded random cases match the brute-force scan | Bad: " + bad);

  const firstCases = [
    ["abracadabra", "cad", 4], ["abracadabra", "abr", 0], ["abracadabra", "xyz", null], ["aaaa", "aa", 0],
    ["mississippi", "issip", 4], ["abc", "abcd", null], ["", "a", null],
  ];
  for (const c of firstCases) {
    number++;
    const expected = c[2];
    const result = findFirstOccurrence(c[0], c[1]);
    const ok = expected === null ? result === null : result !== null && result === expected;
    check(number, ok, "first occurrence of '" + c[1] + "' in '" + c[0] + "' | Expected: " + expected
        + ", Got: " + result);
  }

  number++;
  bad = 0;
  for (let round = 0; round < 600; round++) {
    const text = randomString(rng, rng.nextInt(17));
    const pattern = randomString(rng, 1 + rng.nextInt(5));
    const expected = text.indexOf(pattern);
    const result = findFirstOccurrence(text, pattern);
    if ((result === null) !== (expected === -1) || (expected !== -1 && result !== expected)) {
      bad++;
    }
  }
  check(number, bad === 0, "600 seeded random cases match String.indexOf, with null (not 0) for no match | Bad: " + bad);

  number++;
  // Worst case for a naive scan: "aaaa...ab" against "aaaa...b" re-reads the pattern at every start.
  const text = "a".repeat(200000);
  const pattern = "a".repeat(1000) + "b";
  const started = process.hrtime.bigint();
  const result = findFirstOccurrence(text, pattern);
  const elapsed = Number(process.hrtime.bigint() - started) / 1e9;
  check(number, result === null && elapsed < 2, "a naive-scan worst case (200000 x 1001) finishes in linear time | "
      + elapsed.toFixed(3) + "s");

  number++;
  threw = throwsError(() => findFirstOccurrence("abc", ""), RangeError);
  check(number, threw, "empty pattern raises IllegalArgumentException");

  if (failures > 0) process.exitCode = 1;
}

runTests();
