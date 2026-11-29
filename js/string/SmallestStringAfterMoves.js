/*
 * This problem was asked by Yahoo.
 *
 * You are given a string of length N and a parameter k. The string can be
 * manipulated by taking one of the first k letters and moving it to the end.
 *
 * Write a program to determine the lexicographically smallest string that can
 * be created after an unlimited number of moves.
 *
 * For example, suppose we are given the string daily and k = 1. The best we
 * can create in this case is ailyd
 */

"use strict";

/**
 * Two cases.
 * - k = 1: the only move takes the FIRST letter to the end, i.e. a rotation, and repeated moves reach every
 *   rotation. So the answer is the smallest rotation. It is found in linear time with the classic
 *   two-candidate scan (like comparing two rotation starts i and j and skipping ahead past a common prefix).
 * - k >= 2: any letter among the first two can be sent to the end, which is enough to perform an
 *   adjacent swap anywhere (rotate so the pair sits at the front, send them to the end in the order wanted,
 *   rotate back), so every permutation is reachable and the answer is just the letters sorted. A larger k only
 *   adds moves.
 * k larger than the string is treated as the string's length. k < 1 throws RangeError.
 * Characters are compared as UTF-16 units.
 *
 * Time Complexity: O(N) for k = 1, O(N log N) for k >= 2
 * Space Complexity: O(N)
 */
function smallestString(text, k) {
  if (k < 1) {
    throw new RangeError("k must be at least 1");
  }
  const n = text.length;
  if (n < 2) {
    return text;
  }
  if (k >= 2) {
    // default sort on strings compares UTF-16 code units, like Java's char sort
    return text.split("").sort().join("");
  }

  let i = 0;
  let j = 1;
  let length = 0; // candidate starts i and j, `length` matched characters so far
  while (i < n && j < n && length < n) {
    const a = text.charCodeAt((i + length) % n);
    const b = text.charCodeAt((j + length) % n);
    if (a === b) {
      length++;
      continue;
    }
    if (a > b) {
      i += length + 1;
    } else {
      j += length + 1;
    }
    if (i === j) {
      j++;
    }
    length = 0;
  }
  const start = Math.min(i, j);
  return text.substring(start) + text.substring(0, start);
}

/** Independent oracle: breadth-first search over every string reachable by the moves. */
function smallestStringBySearch(text, k) {
  const seen = new Set([text]);
  let frontier = [text];
  while (frontier.length > 0) {
    const next = [];
    for (const current of frontier) {
      for (let index = 0; index < Math.min(k, current.length); index++) {
        const moved = current.substring(0, index) + current.substring(index + 1) + current.charAt(index);
        if (!seen.has(moved)) {
          seen.add(moved);
          next.push(moved);
        }
      }
    }
    frontier = next;
  }
  let best = text;
  for (const s of seen) {
    if (s < best) {
      best = s;
    }
  }
  return best;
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

/** True if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function runTests() {
  let result = smallestString("daily", 1);
  check(1, result === "ailyd", `prompt example: daily, k = 1 | Expected: ailyd, Got: ${result}`);

  result = smallestString("daily", 2);
  check(2, result === "adily", `k = 2 allows any order: the letters sorted | Expected: adily, Got: ${result}`);

  const texts = ["", "a", "ba", "cba", "cba", "aaaa", "abab", "baba", "zzza", "dcba"];
  const ks = [1, 1, 1, 1, 2, 1, 1, 1, 1, 100];
  const expecteds = ["", "a", "ab", "acb", "abc", "aaaa", "abab", "abab", "azzz", "abcd"];
  let testNumber = 2;
  for (let i = 0; i < texts.length; i++) {
    testNumber++;
    result = smallestString(texts[i], ks[i]);
    const ok = result === expecteds[i]
      && expecteds[i] === smallestStringBySearch(texts[i], Math.min(ks[i], Math.max(texts[i].length, 1)));
    check(testNumber, ok, `'${texts[i]}', k=${ks[i]} | Expected: '${expecteds[i]}', Got: '${result}'`);
  }

  testNumber++;
  check(testNumber, throwsError(() => smallestString("abc", 0), RangeError), "k < 1 raises RangeError");

  testNumber++;
  const rng = new Random(154);
  const bad = [];
  for (let round = 0; round < 1500; round++) {
    const alphabet = 1 + rng.nextInt(3);
    let sb = "";
    const length = rng.nextInt(8);
    for (let i = 0; i < length; i++) {
      sb += String.fromCharCode(97 + rng.nextInt(alphabet));
    }
    const k = 1 + rng.nextInt(4);
    if (smallestString(sb, k) !== smallestStringBySearch(sb, k)) {
      bad.push(`${sb}/${k}`);
    }
  }
  check(testNumber, bad.length === 0, "1500 seeded random strings and values of k match the exhaustive search over "
    + `reachable strings | Bad: [${bad.slice(0, 2).join(", ")}]`);

  testNumber++;
  const bigParts = [];
  for (let i = 0; i < 200000; i++) {
    bigParts.push(String.fromCharCode(97 + rng.nextInt(2)));
  }
  const big = bigParts.join("");
  const rotation = smallestString(big, 1);
  check(testNumber, rotation.length === big.length && (big + big).includes(rotation) && rotation <= big,
    "200000 characters, k = 1, in linear time: a rotation no larger than the original");

  if (failures > 0) process.exitCode = 1;
}

runTests();
