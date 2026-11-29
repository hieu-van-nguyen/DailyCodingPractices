/*
 * This problem was asked by Robinhood.
 *
 * Given an array of strings, group anagrams together.
 *
 * For example, given the following array:
 *
 * ["eat", "ate", "apt", "pat", "tea", "now"]
 *
 * Return:
 *
 * [["eat", "ate", "tea"],
 *  ["apt", "pat"],
 *  ["now"]]
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/**
 * Two words are anagrams exactly when they have the same letters in some order, i.e. the same sorted
 * letters. Use the sorted letters as a map key and collect words under it. A Map keeps insertion
 * order, so groups appear in the order their first word appeared and words inside a group keep input order:
 * for the prompt's list this reproduces its answer exactly. Repeated words are kept (each occurrence is
 * listed). Matching is case sensitive. Letters are Unicode code points.
 *
 * Time Complexity: O(n * k log k) for n words of length up to k
 * Space Complexity: O(n * k)
 */
function groupAnagrams(words) {
  const groups = new Map();
  for (const word of words) {
    const key = Array.from(word, (ch) => ch.codePointAt(0))
      .sort((a, b) => a - b)
      .map((cp) => String.fromCodePoint(cp))
      .join("");
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(word);
  }
  return [...groups.values()];
}

/**
 * Same grouping with an O(k) key per word instead of sorting: a map of letter counts (for any characters, a
 * sorted map of code point to count). Used as the independent check.
 */
function groupAnagramsByCounts(words) {
  const groups = new Map();
  for (const word of words) {
    const counts = new Map();
    for (const ch of word) {
      const cp = ch.codePointAt(0);
      counts.set(cp, (counts.get(cp) || 0) + 1);
    }
    const key = [...counts.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([cp, n]) => `${cp}:${n}`)
      .join(",");
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(word);
  }
  return [...groups.values()];
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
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

/** Java-style list formatting, e.g. [[a, b], [c]]. */
function show(value) {
  return Array.isArray(value) ? `[${value.map(show).join(", ")}]` : String(value);
}

function sortedLetters(word) {
  return word.split("").sort().join("");
}

/** Fisher-Yates shuffle driven by the seeded PRNG (stand-in for Collections.shuffle(list, new Random(seed))). */
function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
}

function runTests() {
  const words = ["eat", "ate", "apt", "pat", "tea", "now"];
  let result = groupAnagrams(words);
  check(
    1,
    isDeepStrictEqual(result, [["eat", "ate", "tea"], ["apt", "pat"], ["now"]]),
    `prompt example | Got: ${show(result)}`,
  );

  const itemsList = [[], ["a"], ["", ""], ["ab", "ba", "ab"], ["abc", "abd"], ["Ab", "bA", "ab"], ["aab", "aba", "abb"]];
  const expecteds = [
    [],
    [["a"]],
    [["", ""]],
    [["ab", "ba", "ab"]],
    [["abc"], ["abd"]],
    [["Ab", "bA"], ["ab"]],
    [["aab", "aba"], ["abb"]],
  ];
  let testNumber = 1;
  for (let i = 0; i < itemsList.length; i++) {
    testNumber++;
    const items = itemsList[i];
    const expected = expecteds[i];
    result = groupAnagrams(items);
    check(
      testNumber,
      isDeepStrictEqual(result, expected) && isDeepStrictEqual(expected, groupAnagramsByCounts(items)),
      `${show(items)} | Expected: ${show(expected)}, Got: ${show(result)}`,
    );
  }

  testNumber++;
  const rng = new Random(195);
  const bad = [];
  for (let round = 0; round < 1500; round++) {
    const items = [];
    const count = rng.nextInt(13);
    for (let w = 0; w < count; w++) {
      let word = "";
      const length = rng.nextInt(5);
      for (let c = 0; c < length; c++) {
        word += "abc".charAt(rng.nextInt(3));
      }
      items.push(word);
    }
    result = groupAnagrams(items);
    const flat = [];
    let sameGroupOk = true;
    const keys = new Set();
    for (const group of result) {
      flat.push(...group);
      for (const w of group) {
        sameGroupOk = sameGroupOk && sortedLetters(w) === sortedLetters(group[0]);
      }
      keys.add(sortedLetters(group[0]));
    }
    const sortedItems = [...items].sort();
    flat.sort();
    const distinctGroupsOk = keys.size === result.length;
    if (
      !isDeepStrictEqual(result, groupAnagramsByCounts(items)) ||
      !isDeepStrictEqual(flat, sortedItems) ||
      !sameGroupOk ||
      !distinctGroupsOk
    ) {
      bad.push(items);
    }
  }
  check(
    testNumber,
    bad.length === 0,
    "1500 seeded random word lists: every word appears once, each group holds true anagrams, no two groups are " +
      `anagrams of each other, and the count-key method agrees | Bad: ${show(bad.slice(0, 1))}`,
  );

  testNumber++;
  const many = [];
  for (let i = 0; i < 50000; i++) {
    const letters = "abcdefghij".split("");
    shuffle(letters, new Random(i % 500));
    many.push(letters.slice(0, 6).join(""));
  }
  let placed = 0;
  for (const group of groupAnagrams(many)) {
    placed += group.length;
  }
  check(testNumber, placed === 50000, "50000 words are all placed");

  if (failures > 0) process.exitCode = 1;
}

runTests();
