/*
 * This problem was asked by Google.
 *
 * Given a word W and a string S, find all starting indices in S which are
 * anagrams of W.
 *
 * For example, given that W is "ab", and S is "abxaba", return 0, 3, and 4.
 */

"use strict";

/** Adds delta to the count of key; deletes the entry when it reaches zero (like Map.merge + remove). */
function bump(map, key, delta) {
  const next = (map.get(key) || 0) + delta;
  if (next === 0) {
    map.delete(key);
  } else {
    map.set(key, next);
  }
}

function countsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    if (b.get(k) !== v) return false;
  }
  return true;
}

/**
 * Fixed-size sliding window of length len(W) over S. Keep a character count for the window and update it
 * incrementally (add the entering character, drop the leaving one) instead of recounting from scratch; the
 * window is an anagram whenever its counts equal W's. Zero counts are removed so map equality compares only
 * real entries. Characters are UTF-16 chars.
 *
 * An empty W has no meaningful anagram positions, so it returns an empty list.
 *
 * Time Complexity: O(n * k) in the worst case where k is the number of distinct characters (each step
 * compares two small count tables)
 * Space Complexity: O(k)
 */
function findAnagramIndices(w, s) {
  const size = w.length;
  const indices = [];
  if (size === 0 || size > s.length) {
    return indices;
  }

  const need = new Map();
  for (let i = 0; i < size; i++) {
    bump(need, w[i], 1);
  }
  const window = new Map();
  for (let i = 0; i < size; i++) {
    bump(window, s[i], 1);
  }

  for (let start = 0; start <= s.length - size; start++) {
    if (start > 0) {
      bump(window, s[start - 1], -1);
      bump(window, s[start + size - 1], 1);
    }
    if (countsEqual(window, need)) {
      indices.push(start);
    }
  }
  return indices;
}

/** Independent oracle: sort every window and compare it with the sorted word. */
function findAnagramIndicesBySorting(w, s) {
  const indices = [];
  const size = w.length;
  if (size === 0 || size > s.length) {
    return indices;
  }
  const sortedW = w.split("").sort().join("");
  for (let start = 0; start + size <= s.length; start++) {
    const window = s.substring(start, start + size).split("").sort().join("");
    if (window === sortedW) {
      indices.push(start);
    }
  }
  return indices;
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
  const ws = ["ab", "aa", "abc", "", "a", "abc", "ab"];
  const ss = ["abxaba", "aaaa", "ab", "abc", "", "cbaebabacd", "abab"];
  const expecteds = [
    [0, 3, 4],
    [0, 1, 2], // overlapping matches
    [], // W longer than S
    [],
    [],
    [0, 6],
    [0, 1, 2],
  ];

  let number = 0;
  for (let i = 0; i < ws.length; i++) {
    number++;
    const result = findAnagramIndices(ws[i], ss[i]);
    check(number, arraysEqual(result, expecteds[i]),
      `W="${ws[i]}", S="${ss[i]}" | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  // Extra (Java): seeded random strings match the sort-every-window oracle.
  number++;
  const rng = new SeededRandom(33);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    let w = "";
    let s = "";
    const wl = rng.nextInt(5);
    const sl = rng.nextInt(16);
    for (let i = 0; i < wl; i++) {
      w += String.fromCharCode(97 + rng.nextInt(3));
    }
    for (let i = 0; i < sl; i++) {
      s += String.fromCharCode(97 + rng.nextInt(3));
    }
    if (!arraysEqual(findAnagramIndices(w, s), findAnagramIndicesBySorting(w, s))) {
      bad++;
    }
  }
  check(number, bad === 0, "1000 seeded random strings match sorting every window | Bad: " + bad);

  if (failures > 0) process.exitCode = 1;
}

runTests();
