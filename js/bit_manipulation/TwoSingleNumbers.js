/*
 * This problem was asked by Facebook.
 *
 * Given an array of integers in which two elements appear exactly once and
 * all other elements appear exactly twice, find the two elements that
 * appear only once.
 *
 * For example, given the array [2, 4, 6, 8, 10, 2, 6, 10], return 4 and 8.
 * The order does not matter.
 *
 * Follow-up: Can you do this in linear time and constant space?
 */

"use strict";

/**
 * Finds the two elements that appear only once (every other element appears exactly twice).
 *
 * Linear time, constant space (this is the follow-up solution). XOR of the whole array cancels every pair
 * and leaves a ^ b, where a and b are the two singles; a != b so that value is non-zero. Any set bit of
 * a ^ b is a bit where a and b differ, so use the lowest set bit to split the numbers into two groups: those
 * with the bit set and those without. a and b land in different groups, and every duplicate pair stays
 * together in one group, so XOR-ing each group separately cancels the pairs and leaves exactly one single per
 * group.
 *
 * Returns the two numbers as a 2-element array sorted ascending (the order is arbitrary in the prompt;
 * sorting makes the result deterministic). Works for any 32-bit int values, negatives included. If the input
 * does not follow the rule the result is unspecified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function findTwoSingles(nums) {
  let xorAll = 0;
  for (const num of nums) {
    xorAll ^= num;
  }

  const lowestBit = xorAll & -xorAll;

  let a = 0;
  let b = 0;
  for (const num of nums) {
    if ((num & lowestBit) !== 0) {
      a ^= num;
    } else {
      b ^= num;
    }
  }
  return [Math.min(a, b), Math.max(a, b)];
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(x, y) {
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

/** Seeded PRNG (mulberry32) standing in for java.util.Random. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  /** nextInt(bound) in [0, bound); nextInt() is a full signed 32-bit int. */
  nextInt(bound) {
    if (bound === undefined) return this.nextUint32() | 0;
    return Math.floor(this.nextDouble() * bound);
  }

  nextDouble() {
    return this.nextUint32() / 4294967296;
  }

  nextBoolean() {
    return this.nextUint32() >= 0x80000000;
  }
}

function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

function runTests() {
  const MIN_VALUE = -2147483648;
  const MAX_VALUE = 2147483647;

  const inputs = [
    [2, 4, 6, 8, 10, 2, 6, 10],
    [1, 2],
    [0, 1], // one single is 0
    [5, 5, 3, 9, 3, 7],
    [-1, 2, -1, 3], // negative duplicates
    [-4, 6, 6, 8], // negative single
    [1, 1, 2, 2, 3, 4, 3, 5],
  ];
  const expected = [[4, 8], [1, 2], [0, 1], [7, 9], [2, 3], [-4, 8], [4, 5]];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = findTwoSingles(inputs[i]);
    check(
      number,
      arraysEqual(result, expected[i]),
      `nums=[${inputs[i].join(", ")}] | Expected: [${expected[i].join(", ")}], Got: [${result.join(", ")}]`,
    );
  }

  number++;
  check(
    number,
    arraysEqual(findTwoSingles([MIN_VALUE, 7, 7, MAX_VALUE]), [MIN_VALUE, MAX_VALUE]) &&
      arraysEqual(findTwoSingles([-5, MIN_VALUE, -5, 3]), [MIN_VALUE, 3]),
    "Integer.MIN_VALUE and MAX_VALUE as singles (lowest set bit may be the sign bit)",
  );

  number++;
  const rng = new Random(34);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const used = new Set();
    const list = [];
    const singles = [0, 0];
    for (let s = 0; s < 2; ) {
      const v = rng.nextInt(3) === 0 ? rng.nextInt(21) - 10 : rng.nextInt();
      if (!used.has(v)) {
        used.add(v);
        singles[s++] = v;
        list.push(v);
      }
    }
    const pairs = rng.nextInt(10);
    for (let p = 0; p < pairs; p++) {
      const v = rng.nextInt(3) === 0 ? rng.nextInt(21) - 10 : rng.nextInt();
      if (!used.has(v)) {
        used.add(v);
        list.push(v);
        list.push(v);
      }
    }
    shuffle(list, rng);
    singles.sort((x, y) => x - y);
    if (!arraysEqual(findTwoSingles(list), singles)) bad++;
  }
  check(number, bad === 0, `2000 seeded random shuffled arrays match the planted singles | Mismatches: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
