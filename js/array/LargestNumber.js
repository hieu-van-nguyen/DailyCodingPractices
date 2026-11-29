/*
 * This problem was asked by Twitter.
 *
 * Given a list of numbers, create an algorithm that arranges them in order
 * to form the largest possible integer. For example, given
 * [10, 7, 76, 415], you should return 77641510.
 */

"use strict";

/**
 * Order the numbers by a pairwise rule: a goes before b when the text a + b is greater than b + a ("7" before
 * "76" because 776 > 767; "9" before "91" because 991 > 919). This comparison is a consistent total order,
 * so sorting with it and joining the result gives the largest concatenation. Comparing plain numbers or plain
 * strings would be wrong, because a prefix like "7" has to be treated as if it repeated itself ("76" vs "7":
 * the 7 wins at 776).
 *
 * Returns a BigInt (the concatenation can exceed 2^53, mirroring Python's arbitrary-precision int); an
 * array of zeros gives 0n (not 000), and an empty array gives 0n. Negative numbers throw RangeError because
 * they have no digits to concatenate in the intended sense.
 *
 * Time Complexity: O(n log n * d) for d digits per number
 * Space Complexity: O(n * d)
 */
function largestNumber(nums) {
  for (const x of nums) {
    if (x < 0) {
      throw new RangeError("numbers must be non-negative");
    }
  }

  const texts = nums.map((x) => String(x));
  texts.sort((a, b) => {
    const left = b + a;
    const right = a + b;
    return left < right ? -1 : left > right ? 1 : 0;
  });
  if (texts.length === 0) {
    return 0n;
  }
  return BigInt(texts.join(""));
}

/** Independent oracle: try every ordering. */
function largestNumberBruteForce(nums) {
  if (nums.length === 0) {
    return 0n;
  }
  const best = [null];
  permute(nums, new Array(nums.length).fill(false), "", best);
  return best[0];
}

function permute(nums, used, prefix, best) {
  let complete = true;
  for (let i = 0; i < nums.length; i++) {
    if (used[i]) {
      continue;
    }
    complete = false;
    used[i] = true;
    permute(nums, used, prefix + String(nums[i]), best);
    used[i] = false;
  }
  if (complete) {
    const value = BigInt(prefix);
    if (best[0] === null || value > best[0]) {
      best[0] = value;
    }
  }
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

function runTests() {
  const inputs = [
    [10, 7, 76, 415],
    [],
    [5],
    [0, 0, 0],
    [3, 30, 34, 5, 9],
    [1, 11, 111],
    [9, 91, 919], // order 9, 919, 91
    [121, 12],
    [0, 10],
    [20, 1],
  ];
  const expected = [77641510n, 0n, 5n, 0n, 9534330n, 111111n, 991991n, 12121n, 100n, 201n];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const result = largestNumber(inputs[i]);
    check(testNumber, result === expected[i], `nums=${fmt(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  testNumber++;
  const rng = new Random(47);
  const pool = [0, 1, 2, 9, 10, 11, 12, 19, 21, 90, 91, 100, 121, 919];
  const bad = [];
  for (let round = 0; round < 300; round++) {
    const nums = new Array(rng.nextInt(7)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = pool[rng.nextInt(pool.length)];
    }
    if (largestNumber(nums) !== largestNumberBruteForce(nums)) {
      bad.push(fmt(nums));
    }
  }
  check(
    testNumber,
    bad.length === 0,
    `300 seeded random lists (heavy on shared prefixes) match all-permutations | Bad: ${fmt(bad.slice(0, 2))}`,
  );

  testNumber++;
  check(
    testNumber,
    throwsError(() => largestNumber([3, -1]), RangeError),
    "negative number raises RangeError",
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
