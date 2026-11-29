/*
 * This problem was asked by Flexport.
 *
 * Given a string s, rearrange the characters so that any two adjacent characters are not the same. If this is not possible, return null.
 *
 * For example, if s = yyz then return yzy. If s = yyy then return null
 */

"use strict";

/** Minimal binary heap ordered by a comparator (smallest per comparator on top). */
class Heap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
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
 * Greedy with a max-heap of (remaining count, character). Repeatedly take the most frequent character that is
 * not the one just placed: pop the top, append it, and hold it back for one step (so it can't be chosen twice
 * in a row) before pushing it back with its count reduced. If the heap is empty while a character is still
 * held back with count left, the same character would have to be adjacent to itself: return null.
 * A rearrangement exists exactly when the most frequent character occurs at most ceil(n / 2) times, i.e.
 * count <= (n + 1) / 2; the greedy achieves it. Ties between characters are broken alphabetically so the
 * result is deterministic (for yyz it is yzy). Characters are UTF-16 units.
 *
 * Time Complexity: O(n log k) for k distinct characters
 * Space Complexity: O(n)
 */
function reorganize(s) {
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
  let held = null; // [count, charCode] of the last placed character
  while (!heap.isEmpty()) {
    const top = heap.pop();
    result.push(String.fromCharCode(top[1]));
    if (held !== null) {
      heap.push(held);
    }
    held = top[0] - 1 > 0 ? [top[0] - 1, top[1]] : null;
  }
  if (held !== null) {
    return null;
  }
  return result.join("");
}

function hasNoEqualNeighbours(text) {
  for (let i = 1; i < text.length; i++) {
    if (text[i] === text[i - 1]) {
      return false;
    }
  }
  return true;
}

/** Independent oracle: try every distinct permutation. */
function canReorganizeByBruteForce(s) {
  const counts = new Array(128).fill(0);
  for (let i = 0; i < s.length; i++) {
    counts[s.charCodeAt(i)]++;
  }
  return anyPermutationValid(counts, s.length, -1);
}

// Enumerates the distinct permutations (by letter counts), abandoning a branch as soon as it puts equal
// letters side by side; no valid permutation is ever skipped, so this is still an exhaustive search.
function anyPermutationValid(counts, remaining, last) {
  if (remaining === 0) {
    return true;
  }
  for (let c = 0; c < counts.length; c++) {
    if (counts[c] > 0 && c !== last) {
      counts[c]--;
      const found = anyPermutationValid(counts, remaining - 1, c);
      counts[c]++;
      if (found) {
        return true;
      }
    }
  }
  return false;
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

function sorted(text) {
  return text.split("").sort().join("");
}

function quote(s) {
  return s === null ? "null" : "'" + s + "'";
}

function runTests() {
  let result = reorganize("yyz");
  check(1, result === "yzy", `prompt example: yyz -> yzy | Got: ${result}`);

  result = reorganize("yyy");
  check(2, result === null, `prompt example: yyy -> null | Got: ${result}`);

  const testCases = [
    ["", ""], ["a", "a"], ["ab", "ab"], ["aab", "aba"], ["aaab", null], ["aabb", "abab"],
    ["aaabb", "ababa"], ["aaaaabbc", null], ["aaaabbc", "ababaca"],
  ];
  let number = 2;
  for (const testCase of testCases) {
    number++;
    result = reorganize(testCase[0]);
    check(number, result === testCase[1], `${quote(testCase[0])} | Expected: ${quote(testCase[1])}, Got: ${quote(result)}`);
  }

  number++;
  const rng = new Random(171);
  const bad = [];
  let solvable = 0;
  for (let round = 0; round < 1500; round++) {
    const alphabet = 1 + rng.nextInt(4);
    const length = rng.nextInt(8);
    let sb = "";
    for (let i = 0; i < length; i++) {
      sb += "abcd"[rng.nextInt(alphabet)];
    }
    const text = sb;
    result = reorganize(text);
    const expected = canReorganizeByBruteForce(text);
    if (expected) {
      solvable++;
    }
    if (
      (result !== null) !== expected ||
      (result !== null && (sorted(result) !== sorted(text) || !hasNoEqualNeighbours(result)))
    ) {
      bad.push(text);
    }
  }
  check(
    number,
    bad.length === 0 && solvable > 300,
    `1500 seeded random strings: possible/impossible matches brute force (${solvable} possible) and every answer is a valid rearrangement | Bad: ${show(bad.slice(0, 3))}`
  );

  number++;
  const text = "ab".repeat(50000) + "c".repeat(49999);
  result = reorganize(text);
  const ok = result !== null && sorted(result) === sorted(text) && hasNoEqualNeighbours(result);
  check(number, ok, "150000 characters on the feasibility boundary (a character filling every other slot) in n log k");

  number++;
  check(
    number,
    reorganize("c".repeat(50002) + "ab".repeat(25000)) === null,
    "one character just over the limit (50002 of 100002) is impossible"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
