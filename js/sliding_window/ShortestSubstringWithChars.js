/*
 * This problem was asked by Square.
 *
 * Given a string and a set of characters, return the shortest substring
 * containing all the characters in the set.
 *
 * For example, given the string "figehaeci" and the set of characters
 * {a, e, i}, you should return "aeci".
 *
 * If there is no substring containing all the characters in the set,
 * return null.
 */

"use strict";

/**
 * Variable-size sliding window. Expand `right` one character at a time, tracking how many times each
 * needed character appears in the window and how many *distinct* needed characters are currently
 * covered (`formed`). Whenever every needed character is covered, record the window if it's the
 * shortest so far, then shrink from `left` until coverage breaks, and keep expanding.
 *
 * An empty character set is trivially satisfied by the empty string. Ties for shortest return the
 * leftmost window. Returns null when no substring contains every character of the set.
 * `chars` is a Set of 1-char strings.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), where k is the size of the character set
 */
function shortestSubstring(s, chars) {
  const need = new Set(chars);
  if (need.size === 0) {
    return "";
  }

  const counts = new Map();
  let formed = 0;
  let bestStart = -1;
  let bestEnd = -1;
  let left = 0;

  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (need.has(ch)) {
      const c = (counts.get(ch) || 0) + 1;
      counts.set(ch, c);
      if (c === 1) {
        formed++;
      }
    }

    while (formed === need.size) {
      if (bestStart < 0 || right - left + 1 < bestEnd - bestStart) {
        bestStart = left;
        bestEnd = right + 1;
      }
      const leftCh = s[left];
      if (need.has(leftCh)) {
        const c = counts.get(leftCh) - 1;
        counts.set(leftCh, c);
        if (c === 0) {
          formed--;
        }
      }
      left++;
    }
  }

  return bestStart < 0 ? null : s.substring(bestStart, bestEnd);
}

/** Independent oracle: check every substring, shortest first, leftmost first. */
function shortestSubstringBruteForce(s, chars) {
  if (chars.size === 0) {
    return "";
  }
  for (let length = 1; length <= s.length; length++) {
    for (let start = 0; start + length <= s.length; start++) {
      const candidate = s.substring(start, start + length);
      let all = true;
      for (const c of chars) {
        if (candidate.indexOf(c) < 0) {
          all = false;
          break;
        }
      }
      if (all) {
        return candidate;
      }
    }
  }
  return null;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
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

/** Formats a (possibly nested) list like Java's List.toString(). */
function fmt(list) {
  return `[${list.map((x) => (Array.isArray(x) ? fmt(x) : String(x))).join(", ")}]`;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function runTests() {
  const strings = ["figehaeci", "abc", "a", "aab", "", "abc", "ADOBECODEBANC"];
  const sets = [new Set(["a", "e", "i"]), new Set(["z"]), new Set(["a"]), new Set(["a", "b"]), new Set(["a"]),
    new Set(), new Set(["A", "B", "C"])];
  const expecteds = ["aeci", null, "a", "ab", null, "", "BANC"]; // "aab" shrinks past the duplicate 'a'

  let number = 0;
  for (let i = 0; i < strings.length; i++) {
    number++;
    const result = shortestSubstring(strings[i], sets[i]);
    const ok = expecteds[i] === null ? result === null : expecteds[i] === result;
    check(number, ok, `s="${strings[i]}", chars=${fmt([...sets[i]].sort())} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  // Extra (Java): seeded random strings match the exhaustive oracle.
  number++;
  const rng = new SeededRandom(61);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    let s = "";
    const length = rng.nextInt(16);
    for (let i = 0; i < length; i++) {
      s += String.fromCharCode(97 + rng.nextInt(5));
    }
    const chars = new Set();
    const count = rng.nextInt(4);
    for (let i = 0; i < count; i++) {
      chars.add(String.fromCharCode(97 + rng.nextInt(5)));
    }
    const got = shortestSubstring(s, chars);
    const want = shortestSubstringBruteForce(s, chars);
    if (got !== want) {
      bad++;
    }
  }
  check(number, bad === 0, "1000 seeded random strings match the exhaustive oracle | Bad: " + bad);

  if (failures > 0) process.exitCode = 1;
}

runTests();
