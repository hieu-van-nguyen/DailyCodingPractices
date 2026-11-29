/*
 * This problem was asked by Airbnb.
 *
 * Given an array of integers, return the largest range, inclusive, of integers that are all included in the array.
 *
 * For example, given the array [9, 6, 1, 3, 8, 10, 12, 11], return (8, 12) since 8, 9, 10, 11, and 12 are all in the array
 *
 * (The range is returned as a two-element array [low, high]; an empty array has no range and returns null.)
 */

"use strict";

/**
 * Put the numbers in a set. A number n starts a range exactly when n - 1 is NOT in the set; from each such
 * start, walk upward while the next integer is present. Each number is visited a constant number of times
 * (once as a possible start check, and at most once inside a walk, because walks only begin at range
 * starts), so the whole thing is linear. Returns [low, high], both inclusive. Ties between ranges of equal
 * size go to the smaller range start. An empty array returns null; duplicates are fine. JS Numbers are exact
 * for the 32-bit integer extremes, so 2147483647 and -2147483648 cause no overflow when probing n - 1 / n + 1.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function largestRange(nums) {
  const present = new Set(nums);
  let best = null;
  for (const start of present) {
    if (present.has(start - 1)) {
      continue;
    }
    let end = start;
    while (present.has(end + 1)) {
      end++;
    }
    if (best === null || end - start > best[1] - best[0] || (end - start === best[1] - best[0] && start < best[0])) {
      best = [start, end];
    }
  }
  return best;
}

/** Independent oracle: sort the distinct values and scan for the longest run of consecutive integers. */
function largestRangeBySorting(nums) {
  const values = [...new Set(nums)].sort((a, b) => a - b);
  if (values.length === 0) {
    return null;
  }
  let best = values[0];
  let runStart = values[0];
  let bestEnd = values[0];
  for (let i = 1; i < values.length; i++) {
    const previous = values[i - 1];
    const current = values[i];
    if (current !== previous + 1) {
      runStart = current;
    }
    if (current - runStart > bestEnd - best) {
      best = runStart;
      bestEnd = current;
    }
  }
  return [best, bestEnd];
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function rangesEqual(a, b) {
  if (a === null || b === null) {
    return a === b;
  }
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function show(range) {
  return range === null ? "null" : `(${range[0]}, ${range[1]})`;
}

function runTests() {
  const prompt = [9, 6, 1, 3, 8, 10, 12, 11];
  let result = largestRange(prompt);
  check(1, rangesEqual(result, [8, 12]), `prompt example | Expected: (8, 12), Got: ${show(result)}`);

  const inputs = [[], [5], [1, 2, 3], [3, 2, 1], [1, 3, 5], [10, 10, 10], [-3, -2, -1, 0, 1], [100, 4, 200, 1, 3, 2], [1, 2, 10, 11], [0, 1, 5, 6, 7, 20]];
  const expecteds = [null, [5, 5], [1, 3], [1, 3], [1, 1], [10, 10], [-3, 1], [1, 4], [1, 2], [5, 7]];
  let number = 1;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    result = largestRange(inputs[i]);
    check(
      number,
      rangesEqual(result, expecteds[i]) && rangesEqual(result, largestRangeBySorting(inputs[i])),
      `[${inputs[i].join(", ")}] | Expected: ${show(expecteds[i])}, Got: ${show(result)}`,
    );
  }

  number++;
  const rng = new Random(193);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const nums = new Array(rng.nextInt(21)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = rng.nextInt(31) - 15;
    }
    if (!rangesEqual(largestRange(nums), largestRangeBySorting(nums))) {
      bad++;
    }
  }
  check(number, bad === 0, `2000 seeded random arrays (with duplicates and negatives) match the sorting method | Bad: ${bad}`);

  number++;
  const n = 300000;
  const big = [];
  for (let i = 0; i < n; i += 2) {
    big.push(i);
  }
  for (let i = 1; i < n; i += 2) {
    big.push(i);
  }
  // Fisher-Yates shuffle (stand-in for Collections.shuffle(list, new Random(7)))
  const shuffleRng = new Random(7);
  for (let i = big.length - 1; i > 0; i--) {
    const j = shuffleRng.nextInt(i + 1);
    [big[i], big[j]] = [big[j], big[i]];
  }
  check(number, rangesEqual(largestRange(big), [0, n - 1]), `${n} shuffled numbers forming one range, in linear time`);

  number++;
  const MAX_VALUE = 2147483647;
  const MIN_VALUE = -2147483648;
  check(
    number,
    rangesEqual(largestRange([MAX_VALUE, MAX_VALUE - 1, MIN_VALUE]), [MAX_VALUE - 1, MAX_VALUE]) &&
      rangesEqual(largestRange([MIN_VALUE, MIN_VALUE + 1]), [MIN_VALUE, MIN_VALUE + 1]),
    "extreme int values do not overflow when probing n - 1 and n + 1",
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
