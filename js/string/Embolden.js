/*
 * This problem was asked by Gusto.
 *
 * Implement the function `embolden(s, lst)` which takes in a string s and list of substrings lst, and wraps all substrings in s with an HTML bold tag `<b>` and `</b>`.
 *
 * If two bold tags overlap or are contiguous, they should be merged.
 *
 * For example, given `s = abcdefg` and `lst = ["bc", "ef"]`, return the string `a<b>bc</b>d<b>ef</b>g`.
 *
 * Given `s = abcdefg` and `lst = ["bcd", "def"]`, return the string `a<b>bcdef</b>g`, since they overlap
 */

"use strict";

/**
 * Mark which characters of s must be bold, then emit one tag pair per run of marked characters:
 * 1. For every substring in lst, find every occurrence in s (overlapping occurrences included: "aa" in
 *    "aaa" occurs at 0 and 1) and mark all of its characters.
 * 2. Walk through s; each maximal run of consecutive marked characters becomes <b>...</b>.
 *    Overlapping substrings and substrings that touch (the end of one right next to the start of the next)
 *    form one run, so they are merged automatically, as the prompt requires.
 * Empty substrings are ignored. Matching is case sensitive.
 *
 * Time Complexity: O(n * m) for m substrings of length up to n (String.indexOf is used for each start)
 * Space Complexity: O(n)
 */
function embolden(s, lst) {
  const bold = new Array(s.length).fill(false);
  for (const word of lst) {
    if (word.length === 0) {
      continue;
    }
    let start = s.indexOf(word);
    while (start !== -1) {
      for (let i = start; i < start + word.length; i++) {
        bold[i] = true;
      }
      start = s.indexOf(word, start + 1);
    }
  }
  const pieces = [];
  for (let i = 0; i < s.length; i++) {
    if (bold[i] && (i === 0 || !bold[i - 1])) {
      pieces.push("<b>");
    }
    pieces.push(s[i]);
    if (bold[i] && (i === s.length - 1 || !bold[i + 1])) {
      pieces.push("</b>");
    }
  }
  return pieces.join("");
}

/** Independent oracle: collect [start, end) intervals, merge overlapping or touching ones, then wrap them. */
function emboldenByIntervals(s, lst) {
  const intervals = [];
  for (const word of lst) {
    if (word.length > 0) {
      for (let i = 0; i <= s.length - word.length; i++) {
        if (s.startsWith(word, i)) {
          intervals.push([i, i + word.length]);
        }
      }
    }
  }
  intervals.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  const merged = [];
  for (const interval of intervals) {
    if (merged.length > 0 && interval[0] <= merged[merged.length - 1][1]) {
      const last = merged[merged.length - 1];
      last[1] = Math.max(last[1], interval[1]);
    } else {
      merged.push([interval[0], interval[1]]);
    }
  }
  const result = [];
  let position = 0;
  for (const interval of merged) {
    result.push(s.substring(position, interval[0]), "<b>", s.substring(interval[0], interval[1]), "</b>");
    position = interval[1];
  }
  result.push(s.substring(position));
  return result.join("");
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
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

function randomString(rng, letters, length) {
  let sb = "";
  for (let i = 0; i < length; i++) {
    sb += letters[rng.nextInt(letters.length)];
  }
  return sb;
}

function runTests() {
  const strings = ["abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "aaa", "abab", "",
    "Hello hello", "abcabc"];
  const lists = [
    ["bc", "ef"],
    ["bcd", "def"],
    ["bc", "de"],                 // contiguous: merged
    [],
    ["xyz"],
    [""],
    ["abcdefg"],
    ["aa"],                       // overlapping occurrences of one substring
    ["ab"],
    ["a"],
    ["hello"],
    ["c", "a"]];
  const expecteds = ["a<b>bc</b>d<b>ef</b>g", "a<b>bcdef</b>g", "a<b>bcde</b>fg", "abcdefg", "abcdefg", "abcdefg",
    "<b>abcdefg</b>", "<b>aaa</b>", "<b>abab</b>", "", "Hello <b>hello</b>", "<b>a</b>b<b>ca</b>b<b>c</b>"];
  let number = 0;
  for (let i = 0; i < strings.length; i++) {
    number++;
    const result = embolden(strings[i], lists[i]);
    check(number, result === expecteds[i] && result === emboldenByIntervals(strings[i], lists[i]),
        "s='" + strings[i] + "', lst=[" + lists[i].join(", ") + "] | Expected: " + expecteds[i] + ", Got: " + result);
  }

  number++;
  const rng = new Random(187);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const s = randomString(rng, "abc", rng.nextInt(15));
    const lst = [];
    const count = rng.nextInt(5);
    for (let i = 0; i < count; i++) {
      lst.push(randomString(rng, "abc", rng.nextInt(4)));
    }
    const result = embolden(s, lst);
    const stripped = result.split("<b>").join("").split("</b>").join("");
    if (result !== emboldenByIntervals(s, lst) || stripped !== s || result.includes("</b><b>")) {
      bad++;
    }
  }
  check(number, bad === 0, "2000 seeded random strings: equals the interval-merge method, the text itself is "
      + "unchanged, and no </b><b> seam is ever left | Bad: " + bad);

  number++;
  const s = "ab".repeat(50000);
  const result = embolden(s, ["ab", "ba"]);
  check(number, result === "<b>" + s + "</b>",
      "100000 characters, overlapping substrings merge into one tag pair");

  if (failures > 0) process.exitCode = 1;
}

runTests();
