/*
 * This problem was asked by Bloomberg.
 *
 * Determine whether there exists a one-to-one character mapping from one
 * string s1 to another s2.
 *
 * For example, given s1 = abc and s2 = bcd, return true since we can map a
 * to b, b to c, and c to d.
 *
 * Given s1 = foo and s2 = bar, return false since the o cannot map to two
 * characters
 */

"use strict";

/**
 * Walk both strings together, recording the forward mapping (s1 char to s2 char) and the reverse mapping
 * (s2 char to s1 char). Both must stay consistent: a character may never map to two different characters
 * (foo to bar fails on the second 'o'), and two different characters may never map to the same one (ab to cc
 * fails, since "one-to-one" also forbids merging). Strings of different lengths can't be mapped position by
 * position. Characters are Unicode code points.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), k = distinct characters
 */
function hasOneToOneMapping(s1, s2) {
  const a = Array.from(s1, (ch) => ch.codePointAt(0));
  const b = Array.from(s2, (ch) => ch.codePointAt(0));
  if (a.length !== b.length) {
    return false;
  }

  const forward = new Map();
  const backward = new Map();
  for (let i = 0; i < a.length; i++) {
    if (!forward.has(a[i])) {
      forward.set(a[i], b[i]);
    } else if (forward.get(a[i]) !== b[i]) {
      return false;
    }
    if (!backward.has(b[i])) {
      backward.set(b[i], a[i]);
    } else if (backward.get(b[i]) !== a[i]) {
      return false;
    }
  }
  return true;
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

/** Independent oracle: both strings follow the same first-occurrence pattern. */
function pattern(s) {
  const firstSeen = new Map();
  let out = "";
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (!firstSeen.has(cp)) {
      firstSeen.set(cp, firstSeen.size);
    }
    out += `${firstSeen.get(cp)},`;
  }
  return out;
}

function runTests() {
  const testCases = [
    ["abc", "bcd", true],
    ["foo", "bar", false], // 'o' would map to both 'a' and 'r'
    ["egg", "add", true],
    ["ab", "cc", false], // two characters can't map to one
    ["aa", "bb", true],
    ["", "", true],
    ["abc", "ab", false], // lengths differ
    ["a", "a", true], // identity mapping
    ["paper", "title", true],
    ["badc", "baba", false],
    ["ab", "ba", true], // a swap is still one-to-one
  ];

  let number = 0;
  for (const [s1, s2, expected] of testCases) {
    number++;
    const result = hasOneToOneMapping(s1, s2);
    check(number, result === expected, `s1="${s1}", s2="${s2}" | Expected: ${expected}, Got: ${result}`);
  }

  // Extra (Java-only) checks: supplementary characters count as one character, and random strings agree with
  // the first-occurrence-pattern oracle.
  number++;
  const smileA = "\uD83D\uDE00";
  const smileB = "\uD83D\uDE01";
  check(
    number,
    hasOneToOneMapping(smileA + smileB, "ab") &&
      !hasOneToOneMapping(smileA + smileB, "aa") &&
      !hasOneToOneMapping(smileA + smileA, "ab") &&
      !hasOneToOneMapping(smileA, "ab"),
    "emoji count as single characters (they share a high surrogate)",
  );

  number++;
  const rng = new Random(58);
  let bad = 0;
  let trues = 0;
  for (let round = 0; round < 3000; round++) {
    const length = rng.nextInt(7);
    let x = "";
    let y = "";
    for (let i = 0; i < length; i++) {
      x += String.fromCharCode("a".charCodeAt(0) + rng.nextInt(3));
      y += String.fromCharCode("p".charCodeAt(0) + rng.nextInt(3));
    }
    const oracle = pattern(x) === pattern(y);
    trues += oracle ? 1 : 0;
    if (hasOneToOneMapping(x, y) !== oracle) {
      bad++;
    }
  }
  check(
    number,
    bad === 0 && trues > 100,
    `3000 seeded random string pairs agree with the first-occurrence-pattern oracle (${trues} isomorphic) | Mismatches: ${bad}`,
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
