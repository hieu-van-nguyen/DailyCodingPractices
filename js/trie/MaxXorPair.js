/*
 * This problem was asked by Salesforce.
 *
 * Given an array of integers, find the maximum XOR of any two elements
 */

"use strict";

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

class Node {
  constructor() {
    this.child = [null, null];
  }
}

/**
 * Binary trie. Insert every number as a fixed-width string of bits, most significant bit first. To find the
 * best partner for x, walk down the trie and at each level prefer the child holding the OPPOSITE bit (it makes
 * that bit of the XOR a 1, and a high bit outweighs all lower ones); fall back to the same bit only when the
 * opposite one doesn't exist. The best XOR over all x is the answer.
 *
 * The two elements must be different positions of the array (equal values at two positions XOR to 0).
 * Fewer than two elements (or a null array), or a negative number, throw RangeError.
 * Values are BigInts (Java long; non-negative, so at most 63 bits and the answer always fits in a long).
 *
 * Time Complexity: O(n * b) for b bits per number
 * Space Complexity: O(n * b)
 */
function maxXorPair(nums) {
  if (nums === null || nums === undefined || nums.length < 2) {
    throw new RangeError("need at least two elements");
  }
  let largest = 0n;
  for (const x of nums) {
    if (x < 0n) {
      throw new RangeError("numbers must be non-negative");
    }
    if (x > largest) {
      largest = x;
    }
  }

  const bits = Math.max(largest.toString(2).length, 1);   // 64 - numberOfLeadingZeros, at least 1 (largest = 0 -> "0")
  const root = new Node();
  let best = 0n;

  insert(root, nums[0], bits);
  for (let i = 1; i < nums.length; i++) {      // compare against earlier elements only: distinct positions
    const candidate = bestPartnerXor(root, nums[i], bits);
    if (candidate > best) {
      best = candidate;
    }
    insert(root, nums[i], bits);
  }
  return best;
}

function insert(root, x, bits) {
  let node = root;
  for (let shift = bits - 1; shift >= 0; shift--) {
    const bit = Number((x >> BigInt(shift)) & 1n);
    if (node.child[bit] === null) {
      node.child[bit] = new Node();
    }
    node = node.child[bit];
  }
}

function bestPartnerXor(root, x, bits) {
  let node = root;
  let result = 0n;
  for (let shift = bits - 1; shift >= 0; shift--) {
    const bit = Number((x >> BigInt(shift)) & 1n);
    if (node.child[1 - bit] !== null) {
      result |= 1n << BigInt(shift);
      node = node.child[1 - bit];
    } else {
      node = node.child[bit];
    }
  }
  return result;
}

/** Independent oracle: every pair of positions. Requires at least two elements. */
function maxXorPairBruteForce(nums) {
  if (nums.length < 2) {
    throw new RangeError("need at least two elements");
  }
  let best = -(1n << 63n);   // Long.MIN_VALUE
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      const v = nums[i] ^ nums[j];
      if (v > best) {
        best = v;
      }
    }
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

function runTests() {
  const inputs = [
    [3n, 10n, 5n, 25n, 2n, 8n],            // 5 ^ 25
    [1n, 2n],
    [5n, 5n],
    [0n, 0n],
    [7n, 7n, 7n],
    [8n, 1n],
    [14n, 70n, 53n, 83n, 49n, 91n, 36n, 80n, 92n, 51n, 66n, 70n],
    [1n, 2n, 4n, 8n, 16n],                // 8 ^ 16
    [1n << 40n, 1n],
  ];
  const expecteds = [28n, 3n, 0n, 0n, 0n, 9n, 127n, 24n, (1n << 40n) + 1n];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = maxXorPair(inputs[i]);
    check(number, result === expecteds[i],
      `nums=[${inputs[i].join(", ")}] | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const rng = new Random(68);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const nums = new Array(2 + rng.nextInt(14));
    const exponent = 1 + rng.nextInt(12);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = BigInt(rng.nextInt((1 << exponent) + 1));
    }
    if (maxXorPair(nums) !== maxXorPairBruteForce(nums)) {
      bad++;
    }
  }
  check(number, bad === 0, `500 seeded random arrays match the all-pairs scan | Bad: ${bad}`);

  number++;
  const big = new Array(20000);
  for (let i = 0; i < big.length; i++) {
    big[i] = BigInt(rng.nextInt(1 << 30));
  }
  const result = maxXorPair(big);
  let bestWithFirst = 0n;
  for (let i = 1; i < big.length; i++) {
    const v = big[0] ^ big[i];
    if (v > bestWithFirst) {
      bestWithFirst = v;
    }
  }
  const ok = result >= bestWithFirst && result < (1n << 30n);
  check(number, ok, "20000 thirty-bit numbers handled quickly and the answer is at least the best pair "
    + `involving the first element | Got: ${result}`);

  const badInputs = [[5n], [], [1n, -2n]];
  for (const badInput of badInputs) {
    number++;
    check(number, throwsError(() => maxXorPair(badInput), RangeError),
      `[${badInput.join(", ")}] raises RangeError (Java IllegalArgumentException)`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
