/*
 * This problem was asked by Facebook.
 *
 * Implement regular expression matching with the following special
 * characters:
 *
 * - `.` (period) which matches any single character
 * - `*` (asterisk) which matches zero or more of the preceding element
 *
 * That is, implement a function that takes in a string and a valid regular
 * expression and returns whether or not the string matches the regular
 * expression.
 *
 * For example, given the regular expression "ra." and the string "ray",
 * your function should return true. The same regular expression on the
 * string "raymond" should return false.
 *
 * Given the regular expression ".*at" and the string "chat", your function
 * should return true. The same regular expression on the string "chats"
 * should return false.
 */

"use strict";

/**
 * Recursive matcher with memoization on (textIndex, patternIndex), matching a full-string regex match
 * (the whole string must be consumed, for patterns using only literals,
 * '.' and '*') without using the regex library. At each pair of indices: if the next pattern token is
 * followed by '*', we either skip it entirely (zero occurrences) or, if the current text character matches,
 * consume one character of text and stay on the same pattern token (one-or-more occurrences). Otherwise we
 * require a direct match and advance both indices by one.
 *
 * Recursion depth is at most about text.length + pattern.length.
 *
 * Time Complexity: O(len(text) * len(pattern)) thanks to memoization.
 * Space Complexity: O(len(text) * len(pattern)) for the memo.
 */
function isMatch(text, pattern) {
  const memo = Array.from({ length: text.length + 1 }, () => new Array(pattern.length + 1).fill(null));
  return match(text, pattern, 0, 0, memo);
}

function matchesChar(text, pattern, i, j) {
  return i < text.length && (pattern.charAt(j) === text.charAt(i) || pattern.charAt(j) === ".");
}

function match(text, pattern, i, j, memo) {
  if (memo[i][j] !== null) {
    return memo[i][j];
  }
  let result;
  if (j === pattern.length) {
    result = i === text.length;
  } else if (j + 1 < pattern.length && pattern.charAt(j + 1) === "*") {
    result = match(text, pattern, i, j + 2, memo) ||
      (matchesChar(text, pattern, i, j) && match(text, pattern, i + 1, j, memo));
  } else {
    result = matchesChar(text, pattern, i, j) && match(text, pattern, i + 1, j + 1, memo);
  }
  memo[i][j] = result;
  return result;
}

// --- Test Suite ---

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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const texts = ["ray", "raymond", "chat", "chats", "", "", "aaa", "aab", "mississippi", "ab"];
  const patterns = ["ra.", "ra.", ".*at", ".*at", "", "a*", "a*", "c*a*b", "mis*is*p*.", ".*"];
  const expected = [true, false, true, false, true, true, true, true, false, true];
  let number = 0;
  for (let i = 0; i < texts.length; i++) {
    number++;
    const result = isMatch(texts[i], patterns[i]);
    check(number, result === expected[i], `text="${texts[i]}", pattern="${patterns[i]}" | Expected: ${expected[i]}, Got: ${result}`);
  }

  // Extra: independent oracle, JS RegExp full match on random valid patterns (literals, '.', 'x*').
  number++;
  const rng = new Random(77);
  const tokens = ["a", "b", "c", "."];
  let bad = 0;
  let matched = 0;
  let firstBad = null;
  for (let round = 0; round < 3000; round++) {
    let pattern = "";
    const tokenCount = rng.nextInt(6);
    for (let t = 0; t < tokenCount; t++) {
      pattern += tokens[rng.nextInt(tokens.length)];
      if (rng.nextInt(3) === 0) {
        pattern += "*";
      }
    }
    let text = "";
    const length = rng.nextInt(8);
    for (let t = 0; t < length; t++) {
      text += String.fromCharCode("a".charCodeAt(0) + rng.nextInt(3));
    }
    const mine = isMatch(text, pattern);
    const oracle = new RegExp("^(?:" + pattern + ")$").test(text);
    if (oracle) {
      matched++;
    }
    if (mine !== oracle) {
      bad++;
      if (firstBad === null) {
        firstBad = `text=${text}, pattern=${pattern}`;
      }
    }
  }
  check(number, bad === 0 && matched > 300, `3000 seeded random texts/patterns match RegExp full ` +
    `matching (${matched} matches) | Bad: ${bad}${firstBad === null ? "" : " e.g. " + firstBad}`);

  // Extra: the memo keeps pathological patterns polynomial.
  number++;
  const longText = "a".repeat(1500);
  const noMatch = isMatch(longText, "a*a*a*a*a*a*a*b");
  const yesMatch = isMatch(longText + "b", "a*a*a*a*a*a*a*b");
  check(number, !noMatch && yesMatch, "1500 characters against a*a*a*a*a*a*a*b stays fast (memoized)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
