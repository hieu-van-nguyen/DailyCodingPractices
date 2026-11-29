/*
 * This problem was asked by Pivotal.
 *
 * A step word is formed by taking a given word, adding a letter, and
 * anagramming the result. For example, starting with the word "APPLE", you
 * can add an "A" and anagram to get "APPEAL".
 *
 * Given a dictionary of words and an input word, create a function that
 * returns all valid step words.
 */

"use strict";

/** Map from code point (lower-cased) to its count. */
function letterCounts(s) {
  const counts = new Map();
  for (const ch of s.toLowerCase()) {
    counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  return counts;
}

function codePointCount(s) {
  return Array.from(s).length;
}

/**
 * A dictionary word is a step word of word exactly when it is one letter longer and its multiset of
 * letters contains all of the input's letters plus one extra. Compare letter counts rather than trying
 * every added letter and every anagram: subtracting the input's counts from the candidate's must leave
 * exactly one letter, and the input must have nothing left over. An anagram may be the identity
 * arrangement, so "APPLES" (APPLE plus S, in order) counts.
 *
 * Matching is case-insensitive; words are returned as spelled in the dictionary, in dictionary order,
 * without duplicates.
 *
 * Time Complexity: O(D * L) for D dictionary words of length about L
 * Space Complexity: O(alphabet) per comparison
 */
function stepWords(dictionary, word) {
  const target = letterCounts(word);
  const size = codePointCount(word) + 1;
  const found = [];
  const seen = new Set();
  for (const candidate of dictionary) {
    if (codePointCount(candidate) !== size || seen.has(candidate)) {
      continue;
    }
    const counts = letterCounts(candidate);
    let targetCovered = true; // target - counts is empty
    for (const [letter, n] of target) {
      if ((counts.get(letter) || 0) < n) {
        targetCovered = false;
        break;
      }
    }
    let extra = 0; // sum of (counts - target)
    for (const [letter, n] of counts) {
      extra += Math.max(0, n - (target.get(letter) || 0));
    }
    if (targetCovered && extra === 1) {
      found.push(candidate);
      seen.add(candidate);
    }
  }
  return found;
}

function sortedLetters(s) {
  const codePoints = Array.from(s.toLowerCase(), (ch) => ch.codePointAt(0));
  codePoints.sort((a, b) => a - b);
  return String.fromCodePoint(...codePoints);
}

/** Independent oracle: add each letter a-z to the word, sort the letters, and compare with sorted dictionary words. */
function stepWordsByTryingLetters(dictionary, word) {
  const reachable = new Set();
  for (let code = 97; code <= 122; code++) {
    reachable.add(sortedLetters(word.toLowerCase() + String.fromCharCode(code)));
  }
  const found = [];
  const seen = new Set();
  for (const candidate of dictionary) {
    if (
      reachable.has(sortedLetters(candidate)) &&
      codePointCount(candidate) === codePointCount(word) + 1 &&
      !seen.has(candidate)
    ) {
      found.push(candidate);
      seen.add(candidate);
    }
  }
  return found;
}

// --- Test Suite ---

/** Seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function show(list) {
  return `[${list.join(", ")}]`;
}

function runTests() {
  const dictionary = ["APPEAL", "APPLES", "APPLE", "LAPPED", "PAPALE", "ORANGE", "PEAL", "PAPERS", "APPLY"];
  let result = stepWords(dictionary, "APPLE");
  const expected = ["APPEAL", "APPLES", "LAPPED", "PAPALE"];
  check(1, arraysEqual(result, expected), `prompt word APPLE (APPEAL = APPLE + A) | Expected: ${show(expected)}, Got: ${show(result)}`);

  result = stepWords(["ABC", "ABCD", "ABDC", "XBCD", "ABCDE"], "ABC");
  check(2, arraysEqual(result, ["ABCD", "ABDC"]), `same letters plus D, in any order | Got: ${show(result)}`);

  check(3, stepWords(dictionary, "ZZZZ").length === 0, "no step words");
  check(4, stepWords([], "APPLE").length === 0, "empty dictionary");

  result = stepWords(["aa", "ab", "ba"], "a");
  check(5, arraysEqual(result, ["aa", "ab", "ba"]), `a one-letter word | Got: ${show(result)}`);

  result = stepWords(["Apples", "APPLES", "apples"], "apple");
  check(6, arraysEqual(result, ["Apples", "APPLES", "apples"]), `case-insensitive, original spelling kept | Got: ${show(result)}`);

  result = stepWords(["APPLES", "APPLES"], "APPLE");
  check(7, arraysEqual(result, ["APPLES"]), `duplicates in the dictionary appear once | Got: ${show(result)}`);

  const ok =
    arraysEqual(stepWords(["ABB"], "AB"), ["ABB"]) &&
    arraysEqual(stepWords(["AAB"], "AB"), ["AAB"]) &&
    stepWords(["ABC"], "AA").length === 0;
  check(8, ok, "repeated letters need the right counts (ABB from AB, but not ABC from AA)");

  const rng = new SeededRandom(94);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    let word = "";
    const length = rng.nextInt(4) + 1;
    for (let i = 0; i < length; i++) {
      word += "abc"[rng.nextInt(3)];
    }
    const words = [];
    for (let w = 0; w < 12; w++) {
      let candidate = "";
      const candidateLength = rng.nextInt(6) + 1;
      for (let i = 0; i < candidateLength; i++) {
        candidate += "abcd"[rng.nextInt(4)];
      }
      words.push(candidate);
    }
    if (!arraysEqual(stepWords(words, word), stepWordsByTryingLetters(words, word))) {
      bad++;
    }
  }
  check(9, bad === 0, `500 seeded random cases match the add-a-letter-and-sort oracle | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
