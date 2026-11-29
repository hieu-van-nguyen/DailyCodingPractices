/*
 * This problem was asked by Spotify.
 *
 * There are N couples sitting in a row of length 2 * N. They are currently
 * ordered randomly, but would like to rearrange themselves so that each
 * couple's partners can sit side by side.
 *
 * What is the minimum number of swaps necessary for this to happen?
 */

"use strict";

/**
 * Returns the minimum number of swaps (of any two people) needed so every couple sits side by side.
 *
 * People are numbered 0..2N-1 and couple k is (2k, 2k + 1), so a person's partner is `person ^ 1`.
 * Sweep the seat pairs from the left: if the person next to row[i] is not the partner, swap the partner
 * into seat i + 1. This greedy is optimal because every seat pair belongs to exactly one cycle of "who is
 * waiting for whom"; a cycle of c couples needs c - 1 swaps whichever order they are resolved in, and
 * fixing a pair can never lengthen another cycle. Equivalently the answer is N minus the number of such
 * cycles.
 *
 * Seats (2i, 2i + 1) are the places a couple can occupy. The row must be a permutation of 0..2N-1
 * (RangeError otherwise). The input is not modified.
 *
 * Time Complexity: O(N)
 * Space Complexity: O(N)
 */
function minSwapsForCouples(row) {
  const n = row.length;
  if (n % 2 !== 0 || !isPermutation(row)) {
    throw new RangeError("row must be a permutation of 0..2N-1");
  }

  const seats = row.slice();
  const where = new Array(n).fill(0);
  for (let seat = 0; seat < n; seat++) {
    where[seats[seat]] = seat;
  }
  let swaps = 0;
  for (let i = 0; i < n; i += 2) {
    const partner = seats[i] ^ 1;
    if (seats[i + 1] !== partner) {
      const j = where[partner];
      const displaced = seats[i + 1];
      seats[i + 1] = partner;
      seats[j] = displaced;
      where[partner] = i + 1;
      where[displaced] = j;
      swaps++;
    }
  }
  return swaps;
}

function isPermutation(row) {
  const seen = new Array(row.length).fill(false);
  for (const person of row) {
    if (!Number.isInteger(person) || person < 0 || person >= row.length || seen[person]) {
      return false;
    }
    seen[person] = true;
  }
  return true;
}

/**
 * Independent oracle: breadth-first search over every arrangement reachable by swapping any two seats.
 * Returns -1 if no arrangement is solved (cannot happen for a valid row).
 */
function minSwapsBruteForce(row) {
  const start = row.slice();
  const seen = new Set();
  seen.add(start.join(","));
  const queue = [start]; // head index instead of shift()
  const depths = [0];
  let head = 0;
  while (head < queue.length) {
    const state = queue[head];
    const steps = depths[head];
    head++;
    if (solved(state)) {
      return steps;
    }
    for (let i = 0; i < state.length; i++) {
      for (let j = i + 1; j < state.length; j++) {
        const swapped = state.slice();
        swapped[i] = state[j];
        swapped[j] = state[i];
        const key = swapped.join(",");
        if (!seen.has(key)) {
          seen.add(key);
          queue.push(swapped);
          depths.push(steps + 1);
        }
      }
    }
  }
  return -1;
}

function solved(state) {
  for (let i = 0; i < state.length; i += 2) {
    if ((state[i] ^ 1) !== state[i + 1]) {
      return false;
    }
  }
  return true;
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

/** Fisher-Yates shuffle (same scheme as Java's Collections.shuffle). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function fmt(array) {
  return "[" + array.join(", ") + "]";
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function permutations(items, k, out) {
  if (k === items.length) {
    out.push(items.slice());
    return;
  }
  for (let i = k; i < items.length; i++) {
    let tmp = items[k];
    items[k] = items[i];
    items[i] = tmp;
    permutations(items, k + 1, out);
    tmp = items[k];
    items[k] = items[i];
    items[i] = tmp;
  }
}

function runTests() {
  const rows = [
    [0, 2, 1, 3],
    [3, 2, 0, 1], // both couples already adjacent
    [],
    [1, 0],
    [0, 2, 4, 6, 7, 1, 3, 5], // a single cycle through all four couples: 4 - 1 swaps
    [5, 4, 2, 6, 3, 1, 0, 7],
    [0, 4, 2, 6, 1, 5, 3, 7],
    [1, 3, 0, 2],
  ];
  const expected = [1, 0, 0, 0, 3, 2, 2, 1];

  let testNumber = 0;
  for (let i = 0; i < rows.length; i++) {
    testNumber++;
    const snapshot = rows[i].slice();
    const result = minSwapsForCouples(rows[i]);
    check(
      testNumber,
      result === expected[i] && arraysEqual(rows[i], snapshot),
      `row=${fmt(rows[i])} | Expected: ${expected[i]}, Got: ${result}`,
    );
  }

  testNumber++;
  let bad = 0;
  let firstBad = "[]";
  for (const people of [2, 4, 6]) {
    const base = [];
    for (let i = 0; i < people; i++) {
      base.push(i);
    }
    const all = [];
    permutations(base, 0, all);
    for (const arrangement of all) {
      if (minSwapsForCouples(arrangement) !== minSwapsBruteForce(arrangement)) {
        if (bad === 0) {
          firstBad = fmt(arrangement);
        }
        bad++;
      }
    }
  }
  check(testNumber, bad === 0, `every arrangement of 1, 2 and 3 couples equals the breadth-first minimum | Bad: ${firstBad}`);

  testNumber++;
  const rng = new Random(58);
  bad = 0;
  firstBad = "[]";
  for (let round = 0; round < 60; round++) {
    const arrangement = [];
    for (let i = 0; i < 8; i++) {
      arrangement.push(i);
    }
    shuffle(arrangement, rng);
    if (minSwapsForCouples(arrangement) !== minSwapsBruteForce(arrangement)) {
      if (bad === 0) {
        firstBad = fmt(arrangement);
      }
      bad++;
    }
  }
  check(testNumber, bad === 0, `60 random arrangements of 4 couples match the breadth-first minimum | Bad: ${firstBad}`);

  const badRows = [[0, 1, 2], [0, 0, 1, 1]];
  for (const badRow of badRows) {
    testNumber++;
    check(
      testNumber,
      throwsError(() => minSwapsForCouples(badRow), RangeError),
      `${fmt(badRow)} raises RangeError`,
    );
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
