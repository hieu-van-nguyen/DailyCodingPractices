/*
 * This problem was asked by Google.
 *
 * Given two strings A and B, return whether or not A can be shifted some
 * number of times to get B.
 *
 * For example, if A is abcde and B is cdeab, return true. If A is abc and
 * B is acb, return false.
 */

"use strict";

/**
 * Every rotation of A appears as a contiguous substring of A + A, and every length-len(A) substring of
 * A + A is a rotation of A. So B is a rotation of A exactly when the lengths match and B occurs in A + A.
 * Zero shifts counts as "some number of times", so a string is a rotation of itself.
 *
 * Time Complexity: O(n) with a linear-time substring search (String.includes is O(n * m) worst
 * case, typically near-linear)
 * Space Complexity: O(n)
 */
function canShiftTo(a, b) {
  return a.length === b.length && (a + a).includes(b);
}

/** Independent oracle: try every rotation explicitly. */
function canShiftToByRotating(a, b) {
  if (a.length !== b.length) {
    return false;
  }
  if (a.length === 0) {
    return true;
  }
  for (let shift = 0; shift < a.length; shift++) {
    if (a.substring(shift) + a.substring(0, shift) === b) {
      return true;
    }
  }
  return false;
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

function randomString(rng) {
  const length = rng.nextInt(7);
  const sb = [];
  for (let i = 0; i < length; i++) {
    sb.push(String.fromCharCode("a".charCodeAt(0) + rng.nextInt(2)));
  }
  return sb.join("");
}

function rotate(s, shift) {
  if (s.length === 0) {
    return s;
  }
  shift %= s.length;
  return s.substring(shift) + s.substring(0, shift);
}

function runTests() {
  const pairs = [
    ["abcde", "cdeab"],
    ["abc", "acb"], // same letters, not a rotation
    ["", ""],
    ["a", "a"],
    ["abc", "abcd"], // different lengths
    ["abab", "baba"], // periodic string
    ["aab", "aba"],
    ["abcde", "abced"],
  ];
  const expecteds = [true, false, true, true, false, true, true, false];

  let testNumber = 0;
  for (let i = 0; i < pairs.length; i++) {
    testNumber++;
    const result = canShiftTo(pairs[i][0], pairs[i][1]);
    check(testNumber, result === expecteds[i],
      `A='${pairs[i][0]}', B='${pairs[i][1]}' | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const rng = new SeededRandom(77);
  let bad = 0;
  for (let round = 0; round < 3000; round++) {
    const a = randomString(rng);
    const b = rng.nextBoolean() ? randomString(rng) : rotate(a, rng.nextInt(a.length + 1));
    if (canShiftTo(a, b) !== canShiftToByRotating(a, b)) {
      bad++;
    }
  }
  check(testNumber, bad === 0, `3000 seeded random pairs match trying every rotation | Mismatches: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
