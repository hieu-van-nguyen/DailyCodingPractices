/*
 * This problem was asked by Airbnb.
 *
 * You come across a dictionary of sorted words in a language you've never
 * seen before. Write a program that returns the correct order of letters in
 * this language.
 *
 * For example, given ['xww', 'wxyz', 'wxyw', 'ywx', 'ywz'], you should
 * return ['x', 'z', 'w', 'y']
 */

"use strict";

/**
 * Each pair of ADJACENT words reveals at most one ordering fact: at the first position where they differ,
 * the letter in the earlier word comes before the letter in the later one. Letters after that position say
 * nothing. Collect these facts as edges, then topologically sort the letters (Kahn's algorithm). Letters
 * never compared with anything are still part of the language and are placed by their first appearance in
 * the words, which also decides ties between independent letters, so the output is deterministic.
 *
 * Throws RangeError for an impossible dictionary: a word followed by its own proper
 * prefix ("abc" before "ab" can't be sorted), or facts that contradict each other (a cycle).
 *
 * Time Complexity: O(total characters)
 * Space Complexity: O(alphabet size^2) in the worst case for edges
 */
function alienOrder(words) {
  const position = new Map(); // first-appearance order
  for (const word of words) {
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      if (!position.has(ch)) position.set(ch, position.size);
    }
  }
  const letters = Array.from(position.keys());
  const after = new Map();
  const inDegree = new Map();
  for (const ch of letters) {
    after.set(ch, new Set());
    inDegree.set(ch, 0);
  }

  for (let i = 0; i + 1 < words.length; i++) {
    const earlier = words[i];
    const later = words[i + 1];
    const common = Math.min(earlier.length, later.length);
    let differed = false;
    for (let j = 0; j < common; j++) {
      const a = earlier[j];
      const b = later[j];
      if (a !== b) {
        const set = after.get(a);
        if (!set.has(b)) {
          set.add(b);
          inDegree.set(b, inDegree.get(b) + 1);
        }
        differed = true;
        break;
      }
    }
    if (!differed && earlier.length > later.length) {
      throw new RangeError(`"${earlier}" cannot come before its own prefix "${later}"`);
    }
  }

  const queue = [];
  let head = 0;
  for (const ch of letters) {
    if (inDegree.get(ch) === 0) {
      queue.push(ch);
    }
  }
  const order = [];
  while (head < queue.length) {
    const ch = queue[head++];
    order.push(ch);
    const successors = Array.from(after.get(ch));
    successors.sort((x, y) => position.get(x) - position.get(y));
    for (const next of successors) {
      const degree = inDegree.get(next) - 1;
      inDegree.set(next, degree);
      if (degree === 0) {
        queue.push(next);
      }
    }
  }

  if (order.length !== letters.length) {
    throw new RangeError("the ordering facts contradict each other");
  }
  return order;
}

/** Independent check: are the words in non-decreasing order when letters are ranked by `order`? */
function isSortedUnder(words, order) {
  const rank = new Map();
  for (let i = 0; i < order.length; i++) {
    rank.set(order[i], i);
  }
  for (let i = 0; i + 1 < words.length; i++) {
    if (compareByRank(words[i], words[i + 1], rank) > 0) {
      return false;
    }
  }
  return true;
}

/** Lexicographic comparison of the rank sequences (a shorter prefix sorts first), like Python list comparison. */
function compareByRank(a, b, rank) {
  const common = Math.min(a.length, b.length);
  for (let i = 0; i < common; i++) {
    const c = Math.sign(rank.get(a[i]) - rank.get(b[i]));
    if (c !== 0) {
      return c;
    }
  }
  return Math.sign(a.length - b.length);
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

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function chars(s) {
  return s.split("");
}

/** Fisher-Yates shuffle (stand-in for Collections.shuffle(list, rng)). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    [list[i - 1], list[j]] = [list[j], list[i - 1]];
  }
}

function runTests() {
  const words = ["xww", "wxyz", "wxyw", "ywx", "ywz"];
  let result = alienOrder(words);
  check(1, arraysEqual(result, chars("xzwy")), `prompt example | Expected: [x, z, w, y], Got: [${result.join(", ")}]`);

  check(2, alienOrder([]).length === 0, "no words");
  check(3, arraysEqual(alienOrder(["abc"]), chars("abc")), "one word: letters in order of appearance");

  const classic = ["wrt", "wrf", "er", "ett", "rftt"];
  result = alienOrder(classic);
  let ok = arraysEqual(result, chars("wertf")) && isSortedUnder(classic, result);
  check(4, ok, `classic example | Expected: [w, e, r, t, f], Got: [${result.join(", ")}]`);

  result = alienOrder(["abc", "abd"]);
  check(5, arraysEqual(result, chars("abcd")), `only c < d is known; the rest keeps first-appearance order | Got: [${result.join(", ")}]`);

  result = alienOrder(["ab", "abc"]);
  check(6, arraysEqual(result, chars("abc")), `a prefix may come before the longer word | Got: [${result.join(", ")}]`);

  const names = ["a word before its own prefix", "a cycle (a < b < a)", "a three-letter cycle"];
  const impossible = [["abc", "ab"], ["ab", "ba", "ab"], ["a", "b", "c", "a"]];
  for (let i = 0; i < impossible.length; i++) {
    const threw = throwsError(() => alienOrder(impossible[i]), RangeError);
    check(7 + i, threw, names[i] + " raises RangeError (Java: IllegalArgumentException)");
  }

  const rng = new Random(45);
  let bad = 0;
  for (let round = 0; round < 400; round++) {
    const shuffled = chars("abcdef");
    shuffle(shuffled, rng);
    const alphabet = shuffled.slice(0, rng.nextInt(6) + 1);
    const rank = new Map();
    for (let i = 0; i < alphabet.length; i++) {
      rank.set(alphabet[i], i);
    }
    const generated = new Set();
    const wordCount = rng.nextInt(9);
    for (let w = 0; w < wordCount; w++) {
      let sb = "";
      const len = rng.nextInt(4) + 1;
      for (let c = 0; c < len; c++) {
        sb += alphabet[rng.nextInt(alphabet.length)];
      }
      generated.add(sb);
    }
    const sortedWords = Array.from(generated);
    sortedWords.sort((x, y) => compareByRank(x, y, rank));
    const order = alienOrder(sortedWords);
    const used = new Set();
    for (const w of sortedWords) {
      for (const ch of w) {
        used.add(ch);
      }
    }
    const usedSorted = Array.from(used).sort();
    const sortedOrder = order.slice().sort();
    if (!arraysEqual(sortedOrder, usedSorted) || !isSortedUnder(sortedWords, order)) {
      bad++;
    }
  }
  check(10, bad === 0, "400 seeded random dictionaries: the order contains every letter and sorts the words | Bad: " + bad);

  if (failures > 0) process.exitCode = 1;
}

runTests();
