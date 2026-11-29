/*
 * This problem was asked by Lyft.
 *
 * Given a list of integers and a number K, return which contiguous elements of
 * the list sum to K.
 *
 * For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return
 * [2, 3, 4], since 2 + 3 + 4 = 9
 */

"use strict";

/**
 * Prefix sums with a hash map. Let prefix[i] be the sum of the first i elements. The slice arr[a..b) sums to
 * k exactly when prefix[b] - prefix[a] = k, i.e. when the prefix sum k smaller than the current one was seen
 * earlier. Scan once, remembering the FIRST position where each prefix sum occurred, and at each element look
 * up (current prefix - k). Unlike a shrinking sliding window, this stays correct when the list contains
 * negative numbers or zeros, where "the sum is too big, so move the left edge" is not a valid argument.
 *
 * Returns the slice (a new array) that ends earliest, and among slices ending at the same place the
 * longest one; null if no non-empty contiguous run sums to k. Prefix sums are plain Numbers, exact up to 2^53.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function findContiguousSum(arr, k) {
  const firstSeen = new Map();
  firstSeen.set(0, 0);
  let total = 0;
  for (let end = 1; end <= arr.length; end++) {
    total += arr[end - 1];
    const start = firstSeen.get(total - k);
    if (start !== undefined) {
      return arr.slice(start, end);
    }
    if (!firstSeen.has(total)) {
      firstSeen.set(total, end);
    }
  }
  return null;
}

/** Independent oracle: whether any non-empty slice sums to k. */
function findContiguousSumByBruteForce(arr, k) {
  for (let a = 0; a < arr.length; a++) {
    let sum = 0;
    for (let b = a; b < arr.length; b++) {
      sum += arr[b];
      if (sum === k) {
        return true;
      }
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

function arraysEqual(a, b) {
  if (a === null || b === null) return a === b;
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function show(a) {
  return a === null ? "null" : `[${a.join(", ")}]`;
}

function sum(values) {
  let total = 0;
  for (const v of values) total += v;
  return total;
}

function runTests() {
  const lists = [
    [1, 2, 3, 4, 5], // prompt example
    [10, 2, -2, -20, 10], // negatives: this slice ends before [-20, 10] does
    [1, 4, 20, 3, 10, 5],
    [1, 2, 3],
    [5],
    [],
    [0, 0], // zeros: earliest-ending slice
    [3, -3, 4], // the longest slice ending at the same place
    [-1, -2, -3],
    [1, -1, 1, -1],
  ];
  const ks = [9, -10, 33, 10, 5, 0, 0, 4, -5, 0];
  const expecteds = [
    [2, 3, 4], [10, 2, -2, -20], [20, 3, 10], null, [5], null, [0], [3, -3, 4], [-2, -3], [1, -1],
  ];
  let number = 0;
  for (let i = 0; i < lists.length; i++) {
    number++;
    const result = findContiguousSum(lists[i], ks[i]);
    const valid = result === null || (sum(result) === ks[i] && result.length > 0);
    check(number, arraysEqual(result, expecteds[i]) && valid, `list=${show(lists[i])}, K=${ks[i]} | Expected: ${show(expecteds[i])}, Got: ${show(result)}`);
  }

  number++;
  const rng = new SeededRandom(513);
  const bad = [];
  let found = 0;
  for (let round = 0; round < 3000; round++) {
    const arr = new Array(rng.nextInt(13));
    for (let i = 0; i < arr.length; i++) {
      arr[i] = rng.nextInt(13) - 6;
    }
    const k = rng.nextInt(25) - 12;
    const result = findContiguousSum(arr, k);
    const exists = findContiguousSumByBruteForce(arr, k);
    if (result !== null) {
      found++;
    }
    let contiguous = result === null;
    if (result !== null) {
      for (let a = 0; a + result.length <= arr.length && !contiguous; a++) {
        contiguous = arraysEqual(arr.slice(a, a + result.length), result);
      }
    }
    if ((result !== null) !== exists
      || (result !== null && (sum(result) !== k || result.length === 0 || !contiguous))) {
      bad.push(`${show(arr)} K=${k}`);
    }
  }
  check(number, bad.length === 0 && found > 300, `3000 seeded random lists with negatives (${found} with an answer): found exactly when a slice sums to K, and the slice is real, contiguous and sums to K | Bad: [${bad.slice(0, 2).join(", ")}]`);

  number++;
  const n = 200000;
  const ascending = Array.from({ length: n }, (_, i) => i + 1);
  const result = findContiguousSum(ascending, (n * (n + 1)) / 2);
  check(number, result !== null && result.length === n, `${n} elements in one pass`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
