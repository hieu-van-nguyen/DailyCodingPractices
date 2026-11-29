/*
 * This problem was asked by Airbnb.
 *
 * Given a list of words, find all pairs of unique indices such that the
 * concatenation of the two words is a palindrome.
 *
 * For example, given the list ["code", "edoc", "da", "d"], return
 * [(0, 1), (1, 0), (2, 3)]
 *
 * (Each pair is returned as an [i, j] array; the result list is sorted.)
 */

"use strict";

function isPalindrome(s) {
  for (let i = 0, j = s.length - 1; i < j; i++, j--) {
    if (s[i] !== s[j]) {
      return false;
    }
  }
  return true;
}

function reverse(s) {
  return s.split("").reverse().join("");
}

/** Collects [i, j] pairs without duplicates and returns them sorted by (i, j). */
class PairSet {
  constructor() {
    this.map = new Map();
  }
  add(i, j) {
    this.map.set(`${i},${j}`, [i, j]);
  }
  toSortedList() {
    return Array.from(this.map.values()).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  }
}

/**
 * Pairs are ordered: (i, j) means words[i] + words[j] is a palindrome, and both (0, 1) and (1, 0) are
 * reported when both orders work. The words are assumed distinct (a duplicate word would collapse in the
 * lookup table).
 *
 * For each word, try every split into (left, right). If left is itself a palindrome, then any
 * other word equal to reverse(right), placed before this word, completes a palindrome:
 * reverse(right) + left + right. Symmetrically, if right is a palindrome, a word equal to
 * reverse(left) placed after works: left + right + reverse(left). The lookup is a hash map from
 * word to index, so each candidate is O(1). Results are collected in a set (some pairs are
 * discovered from both sides) and returned in sorted order.
 *
 * Time Complexity: O(n * k^2), where k is the maximum word length
 * Space Complexity: O(n * k)
 */
function palindromePairs(words) {
  const indexOf = new Map();
  for (let i = 0; i < words.length; i++) {
    indexOf.set(words[i], i);
  }
  const pairs = new PairSet();

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    for (let cut = 0; cut <= word.length; cut++) {
      const left = word.substring(0, cut);
      const right = word.substring(cut);
      if (isPalindrome(left)) {
        const j = indexOf.get(reverse(right));
        if (j !== undefined && j !== i) {
          pairs.add(j, i);
        }
      }
      if (isPalindrome(right)) {
        const j = indexOf.get(reverse(left));
        if (j !== undefined && j !== i) {
          pairs.add(i, j);
        }
      }
    }
  }
  return pairs.toSortedList();
}

/** Independent O(n^2 * k) oracle used only to cross-check small inputs. */
function palindromePairsBruteForce(words) {
  const pairs = new PairSet();
  for (let i = 0; i < words.length; i++) {
    for (let j = 0; j < words.length; j++) {
      if (i !== j && isPalindrome(words[i] + words[j])) {
        pairs.add(i, j);
      }
    }
  }
  return pairs.toSortedList();
}

// --- Test Suite ---

/** Seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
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

function show(pairs) {
  return `[${pairs.map((p) => `(${p[0]}, ${p[1]})`).join(", ")}]`;
}

function runTests() {
  const inputs = [
    ["code", "edoc", "da", "d"],
    [],
    ["a"],
    ["abc"],
    ["bat", "tab", "cat"],
    ["abcd", "dcba", "lls", "s", "sssll"],
    ["a", ""], // the empty word pairs with any palindrome, both orders
    ["race", "car"], // only one direction works: racecar, not carrace
  ];
  const expecteds = [
    "[(0, 1), (1, 0), (2, 3)]",
    "[]",
    "[]",
    "[]",
    "[(0, 1), (1, 0)]",
    "[(0, 1), (1, 0), (2, 4), (3, 2)]",
    "[(0, 1), (1, 0)]",
    "[(0, 1)]",
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = show(palindromePairs(inputs[i]));
    check(number, result === expecteds[i], `words=[${inputs[i].join(", ")}] | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const rng = new SeededRandom(8);
  let mismatches = 0;
  const alphabet = "ab";
  for (let round = 0; round < 300; round++) {
    const pool = new Set();
    const draws = rng.nextInt(9);
    for (let d = 0; d < draws; d++) {
      let sb = "";
      const length = rng.nextInt(5);
      for (let c = 0; c < length; c++) {
        sb += alphabet[rng.nextInt(alphabet.length)];
      }
      pool.add(sb);
    }
    const words = Array.from(pool);
    for (let i = words.length - 1; i > 0; i--) {
      // Fisher-Yates shuffle, like Collections.shuffle(words, rng)
      const j = rng.nextInt(i + 1);
      [words[i], words[j]] = [words[j], words[i]];
    }
    if (show(palindromePairs(words)) !== show(palindromePairsBruteForce(words))) {
      mismatches++;
    }
  }
  check(number, mismatches === 0, `300 seeded random distinct-word lists match the brute-force oracle | Mismatches: ${mismatches}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
