/*
 * This problem was asked by IBM.
 *
 * Given a string with repeated characters, rearrange the string so that no
 * two adjacent characters are the same. If this is not possible, return
 * null.
 *
 * For example, given "aaabbc", you could return "ababac". Given "aaab",
 * return null
 */

"use strict";

/** Minimal binary heap ordered by a comparator (smallest per comparator on top). */
class Heap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  size() {
    return this.items.length;
  }

  isEmpty() {
    return this.items.length === 0;
  }

  push(item) {
    const a = this.items;
    let k = a.length;
    a.push(item);
    while (k > 0) {
      const parent = (k - 1) >> 1;
      if (this.compare(item, a[parent]) >= 0) break;
      a[k] = a[parent];
      k = parent;
    }
    a[k] = item;
  }

  pop() {
    const a = this.items;
    if (a.length === 0) return undefined;
    const top = a[0];
    const last = a.pop();
    const n = a.length;
    if (n > 0) {
      let k = 0;
      const half = n >> 1;
      while (k < half) {
        let child = 2 * k + 1;
        if (child + 1 < n && this.compare(a[child], a[child + 1]) > 0) child++;
        if (this.compare(last, a[child]) <= 0) break;
        a[k] = a[child];
        k = child;
      }
      a[k] = last;
    }
    return top;
  }
}

/**
 * Greedy with a max-heap of (remaining count, character). Each step takes the most frequent character that is
 * not the one just placed: pop the top, append it, and hold it OUT of the heap for one step so it cannot be
 * chosen twice in a row; the character held from the previous step goes back in. Always spending the most
 * frequent letter first keeps the remaining counts as even as possible, so a valid arrangement is found
 * exactly when one exists. If the heap is empty while a held character still has copies left, only that
 * character remains and it would have to sit next to itself, so the answer is null.
 *
 * Ties between equal counts are broken alphabetically, which gives the prompt's "ababac" for "aaabbc".
 * Characters are UTF-16 units; the null input is not allowed.
 *
 * Time Complexity: O(n log k) for k distinct characters
 * Space Complexity: O(k)
 */
function rearrangeNoAdjacent(s) {
  if (typeof s !== "string") {
    throw new TypeError("s must be a string");
  }
  const counts = new Map();
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    counts.set(c, (counts.get(c) || 0) + 1);
  }
  // Entries are [count, charCode]: larger count first, then smaller char first.
  const heap = new Heap((x, y) => (x[0] !== y[0] ? y[0] - x[0] : x[1] - y[1]));
  for (const [c, count] of counts) {
    heap.push([count, c]);
  }

  const result = [];
  let held = null; // [count, charCode] skipped this step
  while (!heap.isEmpty() || held !== null) {
    if (heap.isEmpty()) {
      return null; // only the held character is left
    }
    const top = heap.pop();
    result.push(String.fromCharCode(top[1]));
    if (held !== null) {
      heap.push(held);
    }
    held = top[0] - 1 > 0 ? [top[0] - 1, top[1]] : null;
  }
  return result.join("");
}

/** Independent feasibility rule: the most common character may fill at most every other slot. */
function canRearrange(s) {
  if (s.length === 0) {
    return true;
  }
  const counts = new Map();
  let max = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const n = (counts.get(c) || 0) + 1;
    counts.set(c, n);
    max = Math.max(max, n);
  }
  return max <= Math.trunc((s.length + 1) / 2);
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Java-style list formatting. */
function show(value) {
  if (Array.isArray(value)) return "[" + value.map(show).join(", ") + "]";
  return String(value);
}

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed | 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function noEqualNeighbours(text) {
  for (let i = 1; i < text.length; i++) {
    if (text[i] === text[i - 1]) {
      return false;
    }
  }
  return true;
}

function sorted(text) {
  return text.split("").sort().join("");
}

function valid(original, result) {
  return sorted(result) === sorted(original) && noEqualNeighbours(result);
}

/** Exhaustive search over the distinct permutations of s (counts-based; adjacency checked as they are built). */
function existsByPermutations(s) {
  const counts = new Array(128).fill(0);
  for (let i = 0; i < s.length; i++) {
    counts[s.charCodeAt(i)]++;
  }
  return search(counts, s.length, -1);
}

function search(counts, remaining, last) {
  if (remaining === 0) {
    return true;
  }
  for (let c = 0; c < counts.length; c++) {
    if (counts[c] > 0 && c !== last) {
      counts[c]--;
      const found = search(counts, remaining - 1, c);
      counts[c]++;
      if (found) {
        return true;
      }
    }
  }
  return false;
}

function runTests() {
  let result = rearrangeNoAdjacent("aaabbc");
  check(1, result === "ababac", `prompt example | Expected: ababac, Got: ${result}`);

  result = rearrangeNoAdjacent("aaab");
  check(2, result === null, `prompt example, impossible | Expected: null, Got: ${result}`);

  check(3, rearrangeNoAdjacent("") === "", "empty string");
  check(4, rearrangeNoAdjacent("a") === "a", "single character");
  check(5, rearrangeNoAdjacent("aa") === null, "two equal characters | Expected: null");

  result = rearrangeNoAdjacent("aab");
  check(6, result === "aba", `the tightest possible fit | Expected: aba, Got: ${result}`);

  result = rearrangeNoAdjacent("abcabc");
  check(7, result !== null && valid("abcabc", result), `already balanced | Got: ${result}`);

  let bad = [];
  for (const letters of ["ab", "abc"]) {
    for (let length = 0; length < 8; length++) {
      const total = Math.pow(letters.length, length);
      for (let code = 0; code < total; code++) {
        let sb = "";
        let rest = code;
        for (let i = 0; i < length; i++) {
          sb += letters[rest % letters.length];
          rest = Math.trunc(rest / letters.length);
        }
        const s = sb;
        const r = rearrangeNoAdjacent(s);
        const exists = existsByPermutations(s);
        if (exists !== (r !== null) || (r !== null && !valid(s, r))) {
          bad.push(s);
        }
      }
    }
  }
  check(
    8,
    bad.length === 0,
    `every string up to length 7 over 'ab' and 'abc' agrees with an exhaustive search over permutations | Bad: ${show(bad.slice(0, 3))}`
  );

  const rng = new Random(51);
  bad = [];
  let possible = 0;
  for (let round = 0; round < 500; round++) {
    let sb = "";
    const length = rng.nextInt(31);
    for (let i = 0; i < length; i++) {
      sb += "abcde"[rng.nextInt(5)];
    }
    const s = sb;
    const r = rearrangeNoAdjacent(s);
    if (r !== null) {
      possible++;
    }
    if ((r !== null) !== canRearrange(s) || (r !== null && !valid(s, r))) {
      bad.push(s);
    }
  }
  check(
    9,
    bad.length === 0,
    `500 seeded random strings agree with the max-count <= ceil(n/2) rule (${possible} possible) | Bad: ${show(bad.slice(0, 3))}`
  );

  // Extra: a large input on the feasibility boundary.
  let big = "";
  for (let i = 0; i < 100000; i++) {
    big += i % 2 === 0 ? "a" : "b";
  }
  big += "c".repeat(99999);
  const bigResult = rearrangeNoAdjacent(big);
  check(
    10,
    bigResult !== null && valid(big, bigResult),
    "199999 characters near the feasibility boundary are rearranged validly"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
