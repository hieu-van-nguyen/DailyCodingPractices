/*
 * This problem was asked by Google.
 *
 * Given a string of words delimited by spaces, reverse the words in
 * string. For example, given "hello world here", return "here world hello"
 *
 * Follow-up: given a mutable string representation, can you perform this
 * operation in-place?
 */

"use strict";

/**
 * Split on single spaces and join the pieces back in reverse order. Splitting on ' ' (rather than any
 * whitespace) keeps empty pieces, so runs of repeated spaces survive in mirrored positions.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function reverseWords(s) {
  const pieces = s.split(" ");
  return pieces.reverse().join(" ");
}

function reverseRange(chars, lo, hi) {
  while (lo < hi) {
    const tmp = chars[lo];
    chars[lo] = chars[hi];
    chars[hi] = tmp;
    lo++;
    hi--;
  }
}

/**
 * Follow-up, for a mutable array of characters (1-char strings): reverse the entire buffer (which reverses
 * word order but also spells every word backwards), then reverse each word on its own to fix its spelling.
 * Only swaps -- no extra buffer.
 *
 * Mutates chars and returns it.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function reverseWordsInPlace(chars) {
  const n = chars.length;
  reverseRange(chars, 0, n - 1);

  let i = 0;
  while (i < n) {
    if (chars[i] === " ") {
      i++;
      continue;
    }
    let j = i;
    while (j < n && chars[j] !== " ") {
      j++;
    }
    reverseRange(chars, i, j - 1);
    i = j;
  }
  return chars;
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

function runTests() {
  const testCases = [
    ["hello world here", "here world hello"],
    ["single", "single"],
    ["", ""],
    ["a b", "b a"],
    ["a  b", "b  a"], // repeated space preserved in mirrored place
  ];

  let testNumber = 0;
  for (const testCase of testCases) {
    testNumber++;
    const result = reverseWords(testCase[0]);
    check(testNumber, result === testCase[1],
      `reverseWords("${testCase[0]}") | Expected: "${testCase[1]}", Got: "${result}"`);
  }

  for (const testCase of testCases) {
    testNumber++;
    const chars = testCase[0].split("");
    const result = reverseWordsInPlace(chars);
    check(testNumber, result === chars && chars.join("") === testCase[1],
      `in place "${testCase[0]}" | Expected: "${testCase[1]}", Got: "${chars.join("")}", same object: ${result === chars}`);
  }

  // Extra: the two implementations agree on strings with leading, trailing and repeated spaces.
  testNumber++;
  const rng = new SeededRandom(77);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const chars = new Array(rng.nextInt(12));
    for (let i = 0; i < chars.length; i++) {
      chars[i] = "ab ".charAt(rng.nextInt(3));
    }
    const s = chars.join("");
    const copy = chars.slice();
    if (reverseWordsInPlace(copy).join("") !== reverseWords(s)) {
      bad++;
    }
  }
  check(testNumber, bad === 0, `2000 seeded random strings: in-place version matches reverseWords | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
