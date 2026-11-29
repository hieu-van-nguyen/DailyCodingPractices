/*
 * This problem was asked by Amazon.
 *
 * Consider the following scenario: there are N mice and N holes placed at
 * integer points along a line. Given this, find a method that maps mice to
 * holes such that the largest number of steps any mouse takes is minimized.
 *
 * Each move consists of moving one mouse one unit to the left or right, and
 * only one mouse can fit inside each hole.
 *
 * For example, suppose the mice are positioned at [1, 4, 9, 15], and the
 * holes are located at [10, -5, 0, 16]. In this case, the best pairing would
 * require us to send the mouse at 1 to the hole at -5, so our function should
 * return 6
 */

"use strict";

/**
 * Sort both arrays and pair them in order: the k-th mouse from the left goes to the k-th hole from the left.
 * Crossing pairs never help: if mouse a < b were sent to holes y > x (crossed), swapping to a->x and
 * b->y can only reduce the larger of the two distances (exchange argument), so some optimal solution has no
 * crossings, which is exactly the sorted pairing. The answer is the largest distance in that pairing.
 *
 * The arrays must have equal lengths (RangeError otherwise). With no mice the answer is 0. The inputs are
 * not modified. (Distances of 32-bit positions are exact in a double, so no overflow is possible.)
 *
 * Time Complexity: O(N log N)
 * Space Complexity: O(N) for the sorted copies
 */
function minLargestMove(mice, holes) {
  const sorted = sortedPairs(mice, holes);
  let largest = 0;
  for (let i = 0; i < mice.length; i++) {
    largest = Math.max(largest, Math.abs(sorted[0][i] - sorted[1][i]));
  }
  return largest;
}

function sortedPairs(mice, holes) {
  if (mice.length !== holes.length) {
    throw new RangeError("there must be as many holes as mice");
  }
  const sortedMice = mice.slice().sort((a, b) => a - b);
  const sortedHoles = holes.slice().sort((a, b) => a - b);
  return [sortedMice, sortedHoles];
}

/**
 * The optimal pairing itself: an array of [mouse position, hole position] pairs, ordered left to right.
 */
function assignHoles(mice, holes) {
  const sorted = sortedPairs(mice, holes);
  const pairs = new Array(mice.length);
  for (let i = 0; i < mice.length; i++) {
    pairs[i] = [sorted[0][i], sorted[1][i]];
  }
  return pairs;
}

/** Independent oracle: try every one-to-one assignment of mice to holes. */
function minLargestMoveByPermutations(mice, holes) {
  if (mice.length !== holes.length) {
    throw new RangeError("there must be as many holes as mice");
  }
  if (mice.length === 0) {
    return 0;
  }
  return tryAssignments(mice, holes, new Array(holes.length).fill(false), 0, 0);
}

function tryAssignments(mice, holes, taken, mouse, largestSoFar) {
  if (mouse === mice.length) {
    return largestSoFar;
  }
  let best = Number.MAX_SAFE_INTEGER;
  for (let h = 0; h < holes.length; h++) {
    if (taken[h]) {
      continue;
    }
    taken[h] = true;
    const distance = Math.abs(mice[mouse] - holes[h]);
    best = Math.min(best, tryAssignments(mice, holes, taken, mouse + 1, Math.max(largestSoFar, distance)));
    taken[h] = false;
  }
  return best;
}

// --- Test Suite ---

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

function fmt(arr) {
  return `[${arr.join(", ")}]`;
}

function fmtPairs(pairs) {
  return `[${pairs.map(fmt).join(", ")}]`;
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

function runTests() {
  const result = minLargestMove([1, 4, 9, 15], [10, -5, 0, 16]);
  check(1, result === 6, `prompt example: the mouse at 1 goes to the hole at -5 | Expected: 6, Got: ${result}`);

  const pairs = assignHoles([1, 4, 9, 15], [10, -5, 0, 16]);
  const expectedPairs = [[1, -5], [4, 0], [9, 10], [15, 16]];
  check(2, pairs.length === expectedPairs.length && pairs.every((p, i) => arraysEqual(p, expectedPairs[i])),
    `the pairing is sorted against sorted | Got: ${fmtPairs(pairs)}`);

  const layouts = [
    [[], []],
    [[5], [5]],
    [[5], [-3]],
    [[1, 2], [2, 1]],
    [[0, 10], [4, 6]],
    [[-3, -1, 7], [8, -2, 0]],
    [[3, 3, 3], [1, 5, 3]],
  ];
  const expected = [0, 0, 8, 0, 4, 1, 2];
  let testNumber = 2;
  for (let i = 0; i < layouts.length; i++) {
    testNumber++;
    const mice = layouts[i][0];
    const holes = layouts[i][1];
    const got = minLargestMove(mice, holes);
    const oracle = minLargestMoveByPermutations(mice, holes);
    check(testNumber, got === expected[i] && expected[i] === oracle,
      `mice=${fmt(mice)}, holes=${fmt(holes)} | Expected: ${expected[i]}, Got: ${got}, all assignments: ${oracle}`);
  }

  testNumber++;
  check(testNumber, throwsError(() => minLargestMove([1, 2], [1]), RangeError),
    "different numbers of mice and holes raise RangeError (IllegalArgument)");

  testNumber++;
  const mice = [9, 1, 15, 4];
  const holes = [10, -5, 0, 16];
  minLargestMove(mice, holes);
  check(testNumber, arraysEqual(mice, [9, 1, 15, 4]) && arraysEqual(holes, [10, -5, 0, 16]),
    "the inputs are not reordered");

  testNumber++;
  const rng = new Random(135);
  const bad = [];
  for (let round = 0; round < 1500; round++) {
    const n = rng.nextInt(8);
    const randomMice = new Array(n);
    const randomHoles = new Array(n);
    for (let i = 0; i < n; i++) {
      randomMice[i] = rng.nextInt(41) - 20;
    }
    for (let i = 0; i < n; i++) {
      randomHoles[i] = rng.nextInt(41) - 20;
    }
    if (minLargestMove(randomMice, randomHoles) !== minLargestMoveByPermutations(randomMice, randomHoles)) {
      bad.push(`${fmt(randomMice)} / ${fmt(randomHoles)}`);
    }
  }
  check(testNumber, bad.length === 0,
    `1500 seeded random layouts of up to 7 mice match trying every assignment | Bad: ${fmt(bad.slice(0, 1))}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
