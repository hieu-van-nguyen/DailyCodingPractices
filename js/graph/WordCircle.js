/*
 * This problem was asked by Dropbox.
 *
 * Given a list of words, determine whether the words can be chained to form
 * a circle. A word X can be placed in front of another word Y in a circle if
 * the last character of X is same as the first character of Y.
 *
 * For example, the words ['chair', 'height', 'racket', touch', 'tunic'] can
 * form the following circle: chair --> racket --> touch --> height --> tunic
 * --> chair
 */

"use strict";

/** Last code point of a non-empty string (Java's codePointBefore(length)). */
function lastCodePoint(word) {
  const len = word.length;
  const low = word.charCodeAt(len - 1);
  if (low >= 0xdc00 && low <= 0xdfff && len >= 2) {
    const high = word.charCodeAt(len - 2);
    if (high >= 0xd800 && high <= 0xdbff) {
      return word.codePointAt(len - 2);
    }
  }
  return low;
}

/**
 * Model every word as a directed edge from its first letter to its last letter (letters are Unicode code
 * points). Chaining all the words into a circle is then an Eulerian circuit: a closed walk that uses every
 * edge exactly once. Such a circuit exists exactly when
 * 1. every letter has as many words starting with it as ending with it (in-degree equals out-degree),
 *    and
 * 2. all the words are connected to one another through shared letters.
 * When both hold, Hierholzer's algorithm builds the circuit: walk along unused edges until stuck (back at
 * the start, because degrees balance), and splice in sub-loops while backing out.
 *
 * Returns the words in circle order (the last word's final letter equals the first word's first letter),
 * or null if no circle exists. The circle starts with the first word of the input. An empty list returns
 * null (there is nothing to form a circle with), and an empty (or null) string in the list raises
 * RangeError.
 *
 * Time Complexity: O(n) edges and letters
 * Space Complexity: O(n)
 */
function wordCircle(words) {
  for (const word of words) {
    if (word === null || word === undefined || word.length === 0) {
      throw new RangeError("words must not be empty");
    }
  }
  if (words.length === 0) {
    return null;
  }

  const balance = new Map();
  const adjacent = new Map();
  for (let index = 0; index < words.length; index++) {
    const word = words[index];
    const first = word.codePointAt(0);
    const last = lastCodePoint(word);
    balance.set(first, (balance.get(first) || 0) + 1);
    balance.set(last, (balance.get(last) || 0) - 1);
    if (!adjacent.has(first)) {
      adjacent.set(first, []);
    }
    adjacent.get(first).push(index);
  }
  for (const value of balance.values()) {
    if (value !== 0) {
      return null;
    }
  }

  const stack = [{ letter: words[0].codePointAt(0), via: -1 }];
  const circuit = [];
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const unused = adjacent.get(top.letter);
    if (unused !== undefined && unused.length > 0) {
      const index = unused.pop();
      stack.push({ letter: lastCodePoint(words[index]), via: index });
    } else {
      stack.pop();
      if (top.via !== -1) {
        circuit.push(top.via);
      }
    }
  }

  if (circuit.length !== words.length) {
    return null; // some words are not connected to the rest
  }
  const result = [];
  for (let i = circuit.length - 1; i >= 0; i--) {
    result.push(words[circuit[i]]);
  }
  return result;
}

function canFormCircle(words) {
  return wordCircle(words) !== null;
}

/** Independent oracle: try every ordering of the words and test the circle condition. */
function canFormCircleBruteForce(words) {
  if (words.length === 0) {
    return false;
  }
  return anyOrderingCloses(words, [], new Array(words.length).fill(false));
}

function anyOrderingCloses(words, order, used) {
  const n = words.length;
  if (order.length === n) {
    for (let i = 0; i < n; i++) {
      const current = order[i];
      const next = order[(i + 1) % n];
      if (lastCodePoint(current) !== next.codePointAt(0)) {
        return false;
      }
    }
    return true;
  }
  for (let i = 0; i < n; i++) {
    if (!used[i]) {
      used[i] = true;
      order.push(words[i]);
      const found = anyOrderingCloses(words, order, used);
      order.pop();
      used[i] = false;
      if (found) {
        return true;
      }
    }
  }
  return false;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextInt32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextDouble() {
    return this.nextInt32() / 4294967296;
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
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function arraysEqual(a, b) {
  return a !== null && b !== null && a.length === b.length && a.every((x, i) => x === b[i]);
}

function show(list) {
  return list === null ? "null" : "[" + list.join(", ") + "]";
}

function isValidCircle(words, circle) {
  const sortedWords = words.slice().sort();
  const sortedCircle = circle.slice().sort();
  if (!arraysEqual(sortedWords, sortedCircle)) {
    return false;
  }
  for (let i = 0; i < circle.length; i++) {
    const current = circle[i];
    const next = circle[(i + 1) % circle.length];
    if (current[current.length - 1] !== next[0]) {
      return false;
    }
  }
  return true;
}

function runTests() {
  let words = ["chair", "height", "racket", "touch", "tunic"];
  let circle = wordCircle(words);
  const ok = circle !== null && isValidCircle(words, circle) && circle[0] === "chair";
  check(1, ok, "prompt example | Got: " + show(circle));

  check(2, wordCircle(["ab", "bc", "cd"]) === null,
    "a chain that does not close | Expected: null");
  check(3, wordCircle(["ab", "bc", "ca"]) !== null, "a triangle of letters | Expected: a circle");
  check(4, arraysEqual(["aba"], wordCircle(["aba"])),
    "a word that starts and ends with the same letter is a circle by itself");
  check(5, wordCircle(["ab"]) === null, "a lone word with different ends | Expected: null");
  check(6, wordCircle([]) === null, "empty list | Expected: null");

  // Degrees are balanced, but {a, b} and {c, d} never meet: two separate circles, not one.
  check(7, wordCircle(["ab", "ba", "cd", "dc"]) === null, "balanced degrees but disconnected | Expected: null");

  words = ["ab", "ba", "ab", "ba"];
  circle = wordCircle(words);
  check(8, circle !== null && isValidCircle(words, circle), "repeated words are used once each | Got: " + show(circle));

  // A figure of eight: two loops sharing the letter 'a' must be spliced together.
  words = ["ab", "ba", "ac", "ca"];
  circle = wordCircle(words);
  check(9, circle !== null && isValidCircle(words, circle),
    "two loops through one letter are spliced into one circle | Got: " + show(circle));

  const raised = throwsError(() => wordCircle(["ab", ""]), RangeError);
  check(10, raised, "empty word raises IllegalArgumentException");

  const rng = new Random(65);
  let bad = 0;
  const outcomes = new Set();
  let firstBad = "";
  const alphabet = "abc";
  for (let round = 0; round < 500; round++) {
    const count = rng.nextInt(7);
    const random = [];
    for (let w = 0; w < count; w++) {
      let sb = "";
      const length = 1 + rng.nextInt(3);
      for (let c = 0; c < length; c++) {
        sb += alphabet[rng.nextInt(alphabet.length)];
      }
      random.push(sb);
    }
    const found = wordCircle(random);
    outcomes.add(found !== null);
    if ((found !== null) !== canFormCircleBruteForce(random) || (found !== null && !isValidCircle(random, found))) {
      if (bad === 0) {
        firstBad = show(random);
      }
      bad++;
    }
  }
  check(11, bad === 0 && outcomes.size === 2 && outcomes.has(true) && outcomes.has(false),
    "500 seeded random word lists match an all-orderings search; every circle returned is valid | Bad: "
    + bad + " " + firstBad);

  // Extra (beyond the Python suite): a long chain of words closing into one big circle.
  const ring = [];
  const size = 50000;
  const firsts = ["a", "b", "c"];
  const seconds = ["b", "c", "a"];
  for (let i = 0; i < size; i++) {
    ring.push(firsts[i % 3] + seconds[i % 3]);
  }
  check(12, size % 3 === 2 ? wordCircle(ring) === null : wordCircle(ring) !== null && isValidCircle(ring, wordCircle(ring)),
    "50000 words around the letters a, b, c are chained (or rejected when the cycle does not close)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
