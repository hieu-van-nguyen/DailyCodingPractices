/*
 * This problem was asked by Amazon.
 *
 * Given a string, find the length of the smallest window that contains every
 * distinct character. Characters may appear more than once in the window.
 *
 * For example, given "jiujitsu", you should return 5, corresponding to the
 * final five letters.
 */

"use strict";

/** A window's length together with its text (the Python version returns the tuple (length, window)). */
class Window {
  constructor(length, text) {
    this.length = length;
    this.text = text;
  }

  equals(other) {
    return this.length === other.length && this.text === other.text;
  }

  toString() {
    return `Window[length=${this.length}, text=${this.text}]`;
  }
}

/**
 * Variable-size sliding window. Let D be the number of distinct characters in the whole string. Grow the
 * window on the right, counting how many distinct characters it currently contains; whenever it holds all D,
 * record its size and then shrink it from the left as far as it still holds all D (dropping a character that
 * occurs more than once in the window keeps it valid; dropping the last copy of one breaks it, which ends the
 * shrinking). Every character is added once and removed at most once.
 *
 * Returns the shortest window, the leftmost one if several tie (for the prompt's "jiujitsu" that is
 * "ujits"; the final five letters "jitsu" are an equally short window); an empty string gives (0, "").
 * Characters are UTF-16 code units.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(D)
 */
function smallestWindow(text) {
  const all = new Set();
  for (let i = 0; i < text.length; i++) {
    all.add(text[i]);
  }
  const distinct = all.size;
  const counts = new Map();
  let held = 0;
  let bestLength = Infinity;
  let bestStart = 0;
  let left = 0;
  for (let right = 0; right < text.length; right++) {
    const c = text[right];
    const count = (counts.get(c) || 0) + 1;
    counts.set(c, count);
    if (count === 1) {
      held++;
    }
    while (held === distinct) {
      if (right - left + 1 < bestLength) {
        bestLength = right - left + 1;
        bestStart = left;
      }
      const leaving = text[left];
      const remaining = counts.get(leaving) - 1;
      counts.set(leaving, remaining);
      if (remaining === 0) {
        held--;
      }
      left++;
    }
  }
  if (text.length === 0) {
    return new Window(0, "");
  }
  return new Window(bestLength, text.substring(bestStart, bestStart + bestLength));
}

/**
 * The number the prompt asks for.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(D)
 */
function smallestWindowLength(text) {
  return smallestWindow(text).length;
}

/**
 * Independent oracle: examine every substring from shortest to longest and take the first that has every
 * distinct character.
 */
function smallestWindowByBruteForce(text) {
  const distinct = new Set();
  for (let i = 0; i < text.length; i++) {
    distinct.add(text[i]);
  }
  for (let length = 1; length <= text.length; length++) {
    for (let start = 0; start + length <= text.length; start++) {
      const inside = new Set();
      for (let i = start; i < start + length; i++) {
        inside.add(text[i]);
      }
      if (inside.size === distinct.size) {
        return new Window(length, text.substring(start, start + length));
      }
    }
  }
  return new Window(0, "");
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
  const result = smallestWindow("jiujitsu");
  const ok = result.equals(new Window(5, "ujits")) && new Set(["j", "i", "t", "s", "u"]).size === 5
    && "jitsu".length === result.length;
  check(1, ok, "prompt example: length 5. The prompt's window (the final five letters, 'jitsu') is one of two "
    + "shortest; the leftmost, 'ujits', is returned | Got: " + result);

  const texts = ["", "a", "aaaa", "abc", "abcabc", "aabcbcdbca", "abbbbbbbc", "aaabbbaaa", "xyyzyzyx", "aabbaabb"];
  const expecteds = [
    new Window(0, ""), new Window(1, "a"), new Window(1, "a"), new Window(3, "abc"), new Window(3, "abc"),
    new Window(4, "dbca"), new Window(9, "abbbbbbbc"), new Window(2, "ab"), new Window(3, "zyx"),
    new Window(2, "ab"),
  ];
  let number = 1;
  for (let i = 0; i < texts.length; i++) {
    number++;
    const got = smallestWindow(texts[i]);
    const oracle = smallestWindowByBruteForce(texts[i]);
    check(number, got.length === oracle.length && got.equals(expecteds[i]),
      `"${texts[i]}" | Expected: ${expecteds[i]}, Got: ${got}, brute force: ${oracle}`);
  }

  number++;
  check(number, smallestWindowLength("jiujitsu") === 5, "the length helper returns just the number");

  number++;
  const rng = new SeededRandom(132);
  const bad = [];
  for (let round = 0; round < 1500; round++) {
    const alphabet = 1 + rng.nextInt(5);
    let text = "";
    const length = rng.nextInt(15);
    for (let i = 0; i < length; i++) {
      text += String.fromCharCode(97 + rng.nextInt(alphabet));
    }
    if (!smallestWindow(text).equals(smallestWindowByBruteForce(text))) {
      bad.push(text);
    }
  }
  check(number, bad.length === 0, "1500 seeded random strings match trying every substring (length and leftmost "
    + "window) | Bad: " + fmt(bad.slice(0, 3)));

  number++;
  const big = "ab".repeat(100000) + "c" + "ba".repeat(100000);
  check(number, smallestWindow(big).length === 3, "a 400001-character string is handled in linear time");

  if (failures > 0) process.exitCode = 1;
}

runTests();
