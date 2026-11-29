/*
 * This problem was asked by Amazon.
 *
 * Given an integer k and a string s, find the length of the longest substring
 * that contains at most k distinct characters.
 *
 * For example, given s = "abcba" and k = 2, the longest substring with k
 * distinct characters is "bcb".
 *
 * This problem was asked by Google.
 *
 * A girl is walking along an apple orchard with a bag in each hand. She
 * likes to pick apples from each tree as she goes along, but is meticulous
 * about not putting different kinds of apples in the same bag.
 *
 * Given an input describing the types of apples she will pass on her path,
 * in order, determine the length of the longest portion of her path that
 * consists of just two types of apple trees.
 *
 * For example, given the input [2, 1, 2, 3, 3, 1, 3, 5], the longest
 * portion will involve types 1 and 3, with a length of four.
 *
 * (The orchard is the same problem with k = 2 and a list of tree types
 * instead of a string: the function only indexes and iterates, so any
 * list of items usable as Map keys works.)
 */

"use strict";

/**
 * Classic variable-size sliding window: expand the right edge, and while the window holds more than k
 * distinct items, shrink from the left until it's back within budget. Returns 0 when k is not positive or
 * the input is empty. Works on any array of items (the orchard version); a string argument (Java's String
 * overload) treats each UTF-16 char as an item.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k) for the item-count window
 */
function longestSubstringKDistinct(s, k) {
  const items = typeof s === "string" ? s.split("") : s;
  if (k <= 0 || items.length === 0) {
    return 0;
  }

  const counts = new Map();
  let left = 0;
  let best = 0;

  for (let right = 0; right < items.length; right++) {
    counts.set(items[right], (counts.get(items[right]) || 0) + 1);

    while (counts.size > k) {
      const leftItem = items[left];
      const remaining = counts.get(leftItem) - 1;
      if (remaining === 0) {
        counts.delete(leftItem);
      } else {
        counts.set(leftItem, remaining);
      }
      left++;
    }

    best = Math.max(best, right - left + 1);
  }

  return best;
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
  const strings = ["abcba", "aa", "", "abc", "eceba", "aaaa"];
  const ks = [2, 1, 2, 0, 2, 5];
  const expecteds = [3, 2, 0, 0, 3, 4]; // "bcb", "aa", -, -, "ece", k larger than distinct chars present

  let number = 0;
  for (let i = 0; i < strings.length; i++) {
    number++;
    const result = longestSubstringKDistinct(strings[i], ks[i]);
    check(number, result === expecteds[i],
      `s: "${strings[i]}", k: ${ks[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  const orchards = [
    [2, 1, 2, 3, 3, 1, 3, 5], // the prompt: trees 1 and 3
    [1, 2, 1],
    [0, 1, 2, 2],
    [1, 2, 3, 2, 2],
    [7],
    [],
  ];
  const orchardExpected = [4, 3, 3, 4, 1, 0];
  for (let i = 0; i < orchards.length; i++) {
    number++;
    const result = longestSubstringKDistinct(orchards[i], 2);
    check(number, result === orchardExpected[i],
      `orchard ${fmt(orchards[i])}, k=2 | Expected: ${orchardExpected[i]}, Got: ${result}`);
  }

  const rng = new SeededRandom(81);
  const bad = [];
  for (let round = 0; round < 500; round++) {
    const trees = [];
    const length = rng.nextInt(13);
    for (let i = 0; i < length; i++) {
      trees.push(rng.nextInt(5));
    }
    const k = 1 + rng.nextInt(3);
    let expected = 0;
    for (let i = 0; i < trees.length; i++) {
      for (let j = i; j <= trees.length; j++) {
        if (new Set(trees.slice(i, j)).size <= k) {
          expected = Math.max(expected, j - i);
        }
      }
    }
    if (longestSubstringKDistinct(trees, k) !== expected) {
      bad.push(`${fmt(trees)} k=${k}`);
    }
  }
  number++;
  check(number, bad.length === 0, "500 seeded random orchards match checking every window | Bad: " + fmt(bad.slice(0, 2)));

  if (failures > 0) process.exitCode = 1;
}

runTests();
