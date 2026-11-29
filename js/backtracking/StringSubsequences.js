/*
 * This problem was asked by Microsoft.
 *
 * Given a string, generate all possible subsequences of the string.
 *
 * For example, given the string xyz, return an array or set with the following strings:
 *
 * ```
 * x
 * y
 * z
 * xy
 * xz
 * yz
 * xyz
 * ```
 *
 * Note that zx is not a valid subsequence since it is not in the order of the given string.
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/**
 * A subsequence keeps some of the characters in their original order, so it is a choice of positions: for
 * each length 1..n take every combination of that many positions (generated in increasing position order,
 * which preserves the string's order). Results come out by length, then left to right, exactly as listed in
 * the prompt for "xyz".
 *
 * The empty subsequence is left out, as in the prompt. When characters repeat ("aab") different position
 * sets can spell the same text, so duplicates are dropped, keeping the first occurrence; the result is the
 * list of DISTINCT non-empty subsequences. A string of n different characters has 2^n - 1 of them, so n
 * beyond about 20 is impractical.
 *
 * Time Complexity: O(n * 2^n)
 * Space Complexity: O(n * 2^n) for the result
 */
function subsequences(s) {
  const n = s.length;
  const seen = new Set(); // insertion ordered, like a LinkedHashSet
  for (let length = 1; length <= n; length++) {
    const positions = new Array(length);
    for (let i = 0; i < length; i++) {
      positions[i] = i;
    }
    while (true) {
      let text = "";
      for (const position of positions) {
        text += s[position];
      }
      seen.add(text);

      // advance to the next combination of positions in lexicographic order
      let i = length - 1;
      while (i >= 0 && positions[i] === n - length + i) {
        i--;
      }
      if (i < 0) {
        break;
      }
      positions[i]++;
      for (let j = i + 1; j < length; j++) {
        positions[j] = positions[j - 1] + 1;
      }
    }
  }
  return [...seen];
}

/**
 * Independent oracle: every bitmask over the positions selects one subsequence; collect the distinct
 * non-empty ones as a set. Requires `s.length <= 30`.
 */
function subsequencesByBitmask(s) {
  if (s.length > 30) {
    throw new RangeError("string too long for the bitmask oracle");
  }
  const result = new Set();
  for (let mask = 1; mask < 1 << s.length; mask++) {
    let text = "";
    for (let i = 0; i < s.length; i++) {
      if (((mask >> i) & 1) === 1) {
        text += s[i];
      }
    }
    result.add(text);
  }
  return result;
}

/** True if candidate's characters appear in s in the same order. */
function isSubsequence(candidate, s) {
  let next = 0;
  for (let i = 0; i < s.length && next < candidate.length; i++) {
    if (s[i] === candidate[next]) {
      next++;
    }
  }
  return next === candidate.length;
}

// --- Test Suite ---

// Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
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

// Java-style list formatting: [a, b]
function fmt(list) {
  return `[${list.join(", ")}]`;
}

function sameSet(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

function runTests() {
  const result = subsequences("xyz");
  check(
    1,
    isDeepStrictEqual(result, ["x", "y", "z", "xy", "xz", "yz", "xyz"]),
    `prompt example in the prompt's order | Got: ${fmt(result)}`,
  );

  check(
    2,
    !result.includes("zx") && !isSubsequence("zx", "xyz") && isSubsequence("xz", "xyz"),
    "zx is not a subsequence (order matters)",
  );

  const texts = ["", "a", "ab", "aa", "aab"];
  const expected = [[], ["a"], ["a", "b", "ab"], ["a", "aa"], ["a", "b", "aa", "ab", "aab"]];
  let number = 2;
  for (let i = 0; i < texts.length; i++) {
    number++;
    const got = subsequences(texts[i]);
    check(number, isDeepStrictEqual(got, expected[i]), `'${texts[i]}' | Expected: ${fmt(expected[i])}, Got: ${fmt(got)}`);
  }

  number++;
  const sizes = [];
  let sizesOk = true;
  for (let n = 0; n <= 10; n++) {
    const size = subsequences("abcdefghij".substring(0, n)).length;
    sizes.push(size);
    sizesOk = sizesOk && size === (1 << n) - 1;
  }
  check(number, sizesOk, `n distinct characters give 2^n - 1 subsequences (n = 0..10) | Got: ${fmt(sizes)}`);

  number++;
  const rng = new Random(185);
  const bad = [];
  for (let round = 0; round < 500; round++) {
    let text = "";
    const length = rng.nextInt(10);
    for (let i = 0; i < length; i++) {
      text += "abc"[rng.nextInt(3)];
    }
    const subs = subsequences(text);
    let ok = sameSet(new Set(subs), subsequencesByBitmask(text)) && subs.length === new Set(subs).size;
    for (const sub of subs) {
      ok = ok && isSubsequence(sub, text);
    }
    if (!ok) {
      bad.push(text);
    }
  }
  check(
    number,
    bad.length === 0,
    `500 seeded random strings (many repeated letters): the same set as the bitmask method, no duplicates, and every item is a real subsequence | Bad: ${fmt(bad.slice(0, 3))}`,
  );

  number++;
  const eight = subsequences("abcdefgh");
  let sorted = true;
  for (let i = 1; i < eight.length; i++) {
    sorted = sorted && eight[i - 1].length <= eight[i].length;
  }
  check(number, sorted, "results are ordered by length");

  if (failures > 0) process.exitCode = 1;
}

runTests();
