/*
 * This problem was asked by Facebook.
 *
 * Given three 32-bit integers x, y, and b, return x if b is 1 and y if b is
 * 0, using only mathematical or bit operations. You can assume b can only
 * be 1 or 0.
 */

"use strict";

/**
 * Returns x if b is 1 and y if b is 0, without any conditional branch.
 *
 * Build a mask that is all 1-bits when b === 1 and all 0-bits when b === 0, by negating b (0 -> 0,
 * 1 -> -1, which is all 1-bits in two's complement). ANDing x with the mask and y with its complement,
 * then ORing the two together, selects x or y.
 *
 * Works for every signed 32-bit integer value (JavaScript's bitwise operators already work on 32-bit
 * two's-complement integers, so the result is the same 32 bits as the input and values with the top bit set
 * come back negative; no extra 32-bit mask is needed). b must be 0 or 1; any other value gives an
 * unspecified mix of the bits of x and y.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function select(x, y, b) {
  const mask = -b;
  return (x & mask) | (y & ~mask);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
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

  /** Signed 32-bit int, like Random.nextInt(). */
  nextInt32() {
    return this.nextUint32() | 0;
  }

  nextInt(bound) {
    return Math.floor((this.nextUint32() / 4294967296) * bound);
  }
}

function runTests() {
  const cases = [
    [5, 10, 1, 5],
    [5, 10, 0, 10],
    [0, 0, 1, 0],
    [123456789, 987654321, 1, 123456789],
    [123456789, 987654321, 0, 987654321],
  ];

  let number = 0;
  for (const c of cases) {
    number++;
    const result = select(c[0], c[1], c[2]);
    check(number, result === c[3], `select(x=${c[0]}, y=${c[1]}, b=${c[2]}) | Expected: ${c[3]}, Got: ${result}`);
  }

  number++;
  const MIN_VALUE = -2147483648;
  const MAX_VALUE = 2147483647;
  const edges = [MIN_VALUE, MAX_VALUE, -1, 0, 1, 0xf0f0f0f0 | 0];
  let ok = true;
  for (const x of edges) {
    for (const y of edges) {
      ok = select(x, y, 1) === x && select(x, y, 0) === y && ok;
    }
  }
  check(number, ok, "extreme and negative 32-bit values (top bit set) are selected unchanged");

  number++;
  const rng = new Random(32);
  let bad = 0;
  for (let round = 0; round < 5000; round++) {
    const x = rng.nextInt32();
    const y = rng.nextInt32();
    const b = rng.nextInt(2);
    if (select(x, y, b) !== (b === 1 ? x : y)) {
      bad++;
    }
  }
  check(number, bad === 0, `5000 seeded random (x, y, b) triples match the ternary oracle | Mismatches: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
