/*
 * This problem was asked by Glassdoor.
 *
 * An imminent hurricane threatens the coastal town of Codeville. If at most
 * two people can fit in a rescue boat, and the maximum weight limit for a
 * given boat is k, determine how many boats will be needed to save everyone.
 *
 * For example, given a population with weights [100, 200, 150, 80] and a boat
 * limit of 200, the smallest number of boats required will be three.
 */

"use strict";

/**
 * Greedy with two pointers on the sorted weights. The heaviest remaining person needs a boat anyway; the best
 * partner to offer is the lightest remaining person. If even that pair is over the limit, nobody else fits
 * with this person either (everyone else is heavier than the lightest), so the heaviest goes alone. If the
 * pair fits, taking it wastes nothing: any other partner for the heaviest would be at least as heavy as the
 * lightest, and pairing the lightest with someone else could not leave the remaining people any better off.
 * So: boats += 1 each step, the heavy pointer always moves in, and the light pointer moves in too when the
 * pair fits.
 *
 * Throws RangeError if a weight is negative or exceeds the limit (that person can
 * never be carried), or the limit is not positive while people are waiting. The input array is not modified.
 *
 * Time Complexity: O(n log n) for the sort
 * Space Complexity: O(n) for the sorted copy
 */
function minBoats(weights, limit) {
  for (const w of weights) {
    if (w < 0) {
      throw new RangeError("weights must not be negative");
    }
  }
  if (weights.length > 0) {
    let max = weights[0];
    for (const w of weights) {
      if (w > max) max = w;
    }
    if (limit <= 0 || max > limit) {
      throw new RangeError("someone is too heavy for any boat");
    }
  }

  const ordered = weights.slice().sort((a, b) => a - b);
  let light = 0;
  let heavy = ordered.length - 1;
  let boats = 0;
  while (light <= heavy) {
    if (light < heavy && ordered[light] + ordered[heavy] <= limit) {
      light++;
    }
    heavy--;
    boats++;
  }
  return boats;
}

/** Independent oracle: bitmask DP over every group of people, for small populations. */
function minBoatsBySubsets(weights, limit) {
  const n = weights.length;
  const best = new Array(1 << n).fill(n);
  best[0] = 0;
  for (let mask = 1; mask < 1 << n; mask++) {
    const first = 31 - Math.clz32(mask & -mask); // numberOfTrailingZeros
    const rest = mask & ~(1 << first);
    best[mask] = best[rest] + 1; // the first person rides alone
    for (let j = first + 1; j < n; j++) {
      if (((rest >> j) & 1) === 1 && weights[first] + weights[j] <= limit) {
        best[mask] = Math.min(best[mask], best[rest & ~(1 << j)] + 1);
      }
    }
  }
  return best[(1 << n) - 1];
}

// --- Test Suite ---

// Seeded PRNG (mulberry32); Java's Random stream cannot be reproduced exactly.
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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function toStr(a) {
  return `[${a.join(", ")}]`;
}

/** True if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  let result = minBoats([100, 200, 150, 80], 200);
  check(1, result === 3, `prompt example | Expected: 3, Got: ${result}`);

  const weightLists = [[], [50], [100, 100], [100, 101], [60, 60, 60], [10, 10, 10, 10], [1, 2, 3, 4, 5], [3, 5, 3, 4], [0, 0, 0], [5, 5, 5, 5]];
  const limits = [100, 100, 200, 200, 100, 100, 5, 5, 1, 10];
  const expecteds = [0, 1, 1, 2, 3, 2, 3, 4, 2, 2];
  // notes: [60,60,60] no two fit together; [10,10,10,10] at most TWO per boat however light;
  // [1,2,3,4,5] is (1,4), (2,3), (5)
  let testNumber = 1;
  for (let i = 0; i < weightLists.length; i++) {
    testNumber++;
    result = minBoats(weightLists[i], limits[i]);
    check(testNumber, result === expecteds[i], `weights=${toStr(weightLists[i])}, limit=${limits[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const errors = [];
  const badWeights = [[300], [5, -1], [5]];
  const badLimits = [200, 10, 0];
  for (let i = 0; i < badWeights.length; i++) {
    if (!throwsError(() => minBoats(badWeights[i], badLimits[i]), RangeError)) {
      errors.push(`${toStr(badWeights[i])}, ${badLimits[i]}`);
    }
  }
  check(testNumber, errors.length === 0, `too-heavy, negative and zero-limit cases raise RangeError | Accepted: ${toStr(errors)}`);

  testNumber++;
  const original = [100, 200, 150, 80];
  minBoats(original, 200);
  check(testNumber, arraysEqual(original, [100, 200, 150, 80]), "the input array is not reordered");

  testNumber++;
  const rng = new Random(111);
  const bad = [];
  for (let round = 0; round < 1500; round++) {
    const limit = rng.nextInt(15) + 1;
    const weights = new Array(rng.nextInt(11));
    for (let i = 0; i < weights.length; i++) {
      weights[i] = rng.nextInt(limit + 1);
    }
    if (minBoats(weights, limit) !== minBoatsBySubsets(weights, limit)) {
      bad.push(`${toStr(weights)}, ${limit}`);
    }
  }
  check(testNumber, bad.length === 0, `1500 seeded random populations match the exhaustive subset DP | Bad: ${toStr(bad.slice(0, Math.min(2, bad.length)))}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
