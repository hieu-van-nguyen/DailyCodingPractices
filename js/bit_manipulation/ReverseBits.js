/*
 * This problem was asked by Facebook.
 *
 * Given a 32-bit integer, return the number with its bits reversed.
 *
 * For example, given the binary number 1111 0000 1111 0000 1111 0000 1111
 * 0000, return 0000 1111 0000 1111 0000 1111 0000 1111
 */

"use strict";

/**
 * Reverses the 32 bits of an unsigned 32-bit value.
 *
 * Repeats 32 times: shift the result left to make room, copy n's lowest bit into it, then shift n right to
 * expose the next bit. The first bit read (n's least significant) ends up as the result's most significant
 * bit.
 *
 * The value is passed and returned as a Number holding an unsigned 32-bit value, so that the top bit
 * does not turn into a sign bit (a signed int32 such as 0xF0F0F0F0 | 0 is negative). Use `x >>> 0` to
 * convert a signed int32. Throws RangeError if n is not an integer in [0, 2^32).
 *
 * Time Complexity: O(32) = O(1)
 * Space Complexity: O(1)
 */
function reverseBits(n) {
  if (!Number.isInteger(n) || n < 0 || n >= 2 ** 32) {
    throw new RangeError("n must be an unsigned 32-bit integer");
  }

  let result = 0;
  for (let i = 0; i < 32; i++) {
    result = ((result << 1) | (n & 1)) >>> 0;
    n >>>= 1;
  }
  return result;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True when fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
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
}

function bin32(v) {
  return v.toString(2).padStart(32, "0");
}

/** Reimplementation of the JDK's Integer.reverse (mask-and-swap), used as an independent oracle. */
function integerReverse(i) {
  i = ((i & 0x55555555) << 1) | ((i >>> 1) & 0x55555555);
  i = ((i & 0x33333333) << 2) | ((i >>> 2) & 0x33333333);
  i = ((i & 0x0f0f0f0f) << 4) | ((i >>> 4) & 0x0f0f0f0f);
  // reverse the four bytes
  return (i << 24) | ((i & 0xff00) << 8) | ((i >>> 8) & 0xff00) | (i >>> 24);
}

function runTests() {
  const cases = [
    [0xf0f0f0f0, 0x0f0f0f0f], // the prompt's example
    [0x00000000, 0x00000000],
    [0xffffffff, 0xffffffff],
    [0x00000001, 0x80000000],
    [0x80000000, 0x00000001],
    [0x00000002, 0x40000000],
    [0b1011, 0b11010000000000000000000000000000], // 1011 -> 1101 followed by 28 zeros
  ];

  let number = 0;
  for (const c of cases) {
    number++;
    const result = reverseBits(c[0]);
    check(number, result === c[1], `n=${bin32(c[0])} | Expected: ${bin32(c[1])}, Got: ${bin32(result)}`);
  }

  // Reversing twice must return the original, for a spread of values.
  number++;
  const samples = [0, 1, 12345, 0xdeadbeef, 0x12345678, 0xfffffffe, 2 ** 31 + 1];
  let ok = true;
  for (const n of samples) {
    ok = reverseBits(reverseBits(n)) === n && ok;
  }
  check(number, ok, "reversing twice restores the original");

  // Cross-check against the string-reversal formulation.
  number++;
  ok = true;
  for (const n of samples) {
    ok = reverseBits(n) === parseInt(bin32(n).split("").reverse().join(""), 2) && ok;
  }
  check(number, ok, "matches reversing the 32-character binary string");

  for (const bad of [-1, 2 ** 32]) {
    number++;
    if (throwsError(() => reverseBits(bad), RangeError)) {
      check(number, true, `n=${bad} raises RangeError`);
    } else {
      check(number, false, `n=${bad} | Expected: RangeError, Got: no exception or another error`);
    }
  }

  // Extra check: agrees with an in-file copy of the JDK's Integer.reverse on the unsigned view of random ints.
  number++;
  const rng = new Random(32);
  let mismatches = 0;
  for (let round = 0; round < 5000; round++) {
    const x = rng.nextInt32();
    if (reverseBits(x >>> 0) !== integerReverse(x) >>> 0) {
      mismatches++;
    }
  }
  check(
    number,
    mismatches === 0,
    `5000 seeded random ints match Integer.reverse (via >>> 0 unsigned view) | Mismatches: ${mismatches}`
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
