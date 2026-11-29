/*
 * This problem was asked by Twitter.
 *
 * Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
 *
 * For example, given the string tweet, return tteew. eettw would also be acceptable
 *
 * This problem was asked by Twitter.
 *
 * Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
 *
 * For example, given the string tweet, return tteew. eettw would also be acceptable
 */

"use strict";

function countCodePoints(s) {
  const counts = new Map(); // insertion order = first appearance
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    counts.set(cp, (counts.get(cp) || 0) + 1);
  }
  return counts;
}

/**
 * Count the characters (Unicode code points), then write each character repeated by its count, most frequent
 * first. Equal counts are ordered by first appearance in the input (the prompt allows any order), which makes
 * the output deterministic: "tweet" -> "tteew" (t and e both occur twice, t came first). All copies of a
 * character stay together, as in the prompt's examples.
 *
 * Time Complexity: O(n + k log k) for k distinct characters
 * Space Complexity: O(n)
 */
function sortByFrequency(s) {
  const counts = countCodePoints(s);
  const ordered = Array.from(counts.keys());
  ordered.sort((a, b) => counts.get(b) - counts.get(a)); // Array.sort is stable: ties keep first-appearance order
  const out = [];
  for (const cp of ordered) {
    out.push(String.fromCodePoint(cp).repeat(counts.get(cp)));
  }
  return out.join("");
}

function sortedCodePoints(s) {
  return Array.from(s, (ch) => ch.codePointAt(0)).sort((a, b) => a - b);
}

/** True if result is a rearrangement of original with each character's copies together and counts never increasing. */
function isValidFrequencySort(original, result) {
  const a = sortedCodePoints(original);
  const b = sortedCodePoints(result);
  if (a.length !== b.length || a.some((x, i) => x !== b[i])) {
    return false;
  }
  const counts = countCodePoints(original);
  const groups = [];
  for (const ch of result) {
    const cp = ch.codePointAt(0);
    if (groups.length === 0 || groups[groups.length - 1] !== cp) {
      groups.push(cp);
    }
  }
  if (groups.length !== counts.size) {
    return false;
  }
  for (let i = 0; i + 1 < groups.length; i++) {
    if (counts.get(groups[i]) < counts.get(groups[i + 1])) {
      return false;
    }
  }
  return true;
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
  let result = sortByFrequency("tweet");
  check(1, result === "tteew", `prompt example: tweet -> tteew | Got: ${result}`);

  check(2, isValidFrequencySort("tweet", "tteew") && isValidFrequencySort("tweet", "eettw")
    && !isValidFrequencySort("tweet", "tewet") && !isValidFrequencySort("tweet", "wtteee"),
  "sanity check of the validator (the prompt's two answers are valid; split groups and wrong letters are not)");

  const cases = [["", ""], ["a", "a"], ["aab", "aab"], ["baa", "aab"], ["abc", "abc"], ["cccaaa", "cccaaa"],
    ["Aabb", "bbAa"], ["112233", "112233"], ["mississippi", "iiiissssppm"]];
  let testNumber = 2;
  for (const c of cases) {
    testNumber++;
    result = sortByFrequency(c[0]);
    check(testNumber, result === c[1] && isValidFrequencySort(c[0], result),
      `'${c[0]}' | Expected: '${c[1]}', Got: '${result}'`);
  }

  testNumber++;
  const rng = new Random(189);
  const alphabet = "abcdeAB 1";
  const bad = [];
  for (let round = 0; round < 2000; round++) {
    let sb = "";
    const length = rng.nextInt(31);
    for (let i = 0; i < length; i++) {
      sb += alphabet.charAt(rng.nextInt(alphabet.length));
    }
    if (!isValidFrequencySort(sb, sortByFrequency(sb))) {
      bad.push(sb);
    }
  }
  check(testNumber, bad.length === 0, `2000 seeded random strings give a valid frequency ordering | Bad: [${bad.slice(0, 2).join(", ")}]`);

  testNumber++;
  const bigParts = [];
  for (let rep = 0; rep < 400; rep++) {
    for (let i = 0; i < 26; i++) {
      bigParts.push(String.fromCharCode(97 + i).repeat(i + 1));
    }
  }
  const text = bigParts.join("");
  result = sortByFrequency(text);
  check(testNumber, isValidFrequencySort(text, result) && result.charAt(0) === "z",
    `${text.length} characters in O(n + k log k)`);

  testNumber++;
  const emoji = "a\uD83D\uDE00\uD83D\uDE00b";
  const sorted = sortByFrequency(emoji);
  check(testNumber, sorted === "\uD83D\uDE00\uD83D\uDE00ab" && isValidFrequencySort(emoji, sorted),
    "characters outside the BMP (surrogate pairs) are kept whole");

  if (failures > 0) process.exitCode = 1;
}

runTests();
