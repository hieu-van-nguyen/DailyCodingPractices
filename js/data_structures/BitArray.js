/*
 * This problem was asked by Amazon.
 *
 * Implement a bit array.
 *
 * A bit array is a space efficient array that holds a value of 1 or 0 at
 * each index.
 *
 * init(size): initialize the array with size
 * set(i, val): updates index at i with val where val is either 1 or 0.
 * get(i): gets the value at index i
 */

"use strict";

/**
 * Packs 8 bits per byte into a Uint8Array, so `size` bits take ceil(size / 8) bytes instead of one object (or
 * even one byte) per bit. Bit i lives in byte floor(i / 8) at position i % 8. The constructor is init(size).
 *
 * All bits start at 0. Out-of-range (or non-integer) indices throw RangeError (Java: IndexOutOfBoundsException)
 * and values other than 0 or 1 throw RangeError (Java: IllegalArgumentException); a negative size throws
 * RangeError.
 *
 * Time Complexity: O(1) per get/set
 * Space Complexity: O(size / 8)
 */
class BitArray {
  constructor(size) {
    if (!Number.isInteger(size) || size < 0) {
      throw new RangeError("size must be a non-negative integer");
    }
    this._size = size;
    this._bytes = new Uint8Array(Math.ceil(size / 8));
  }

  /** Number of bits. */
  size() {
    return this._size;
  }

  /** Number of bytes backing the array (for tests). */
  byteCount() {
    return this._bytes.length;
  }

  _check(i) {
    if (!Number.isInteger(i) || i < 0 || i >= this._size) {
      throw new RangeError(`index ${i} out of range for size ${this._size}`);
    }
  }

  /** Sets the bit at index i to val (0 or 1). The index is validated before the value, as in the Python. */
  set(i, val) {
    this._check(i);
    if (val !== 0 && val !== 1) {
      throw new RangeError("val must be 0 or 1");
    }
    const byte = Math.floor(i / 8);
    if (val === 1) {
      this._bytes[byte] |= 1 << (i % 8);
    } else {
      this._bytes[byte] &= ~(1 << (i % 8));
    }
  }

  /** Returns the bit (0 or 1) at index i. */
  get(i) {
    this._check(i);
    return (this._bytes[Math.floor(i / 8)] >> (i % 8)) & 1;
  }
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

function render(bits) {
  const parts = [];
  for (let i = 0; i < bits.size(); i++) {
    parts.push(bits.get(i));
  }
  return `[${parts.join(", ")}]`;
}

/** Returns null if call() threw an instance of ErrorClass, otherwise a description of what happened. */
function expectThrows(call, ErrorClass) {
  try {
    call();
    return "no exception";
  } catch (e) {
    return e instanceof ErrorClass ? null : (e && e.constructor ? e.constructor.name : String(e));
  }
}

function runTests() {
  const bits = new BitArray(20);
  let allZero = true;
  for (let i = 0; i < 20; i++) {
    allZero = allZero && bits.get(i) === 0;
  }
  check(1, allZero, "all bits start at 0");

  for (const i of [0, 7, 8, 19]) {
    bits.set(i, 1);
  }
  let matches = true;
  for (let i = 0; i < 20; i++) {
    const expected = (i === 0 || i === 7 || i === 8 || i === 19) ? 1 : 0;
    matches = matches && bits.get(i) === expected;
  }
  check(2, matches, `bits at byte boundaries (0, 7, 8, 19) | Got: ${render(bits)}`);

  bits.set(7, 0);
  check(3, bits.get(7) === 0 && bits.get(0) === 1 && bits.get(8) === 1, "clearing one bit leaves its neighbours alone");

  bits.set(8, 1);
  bits.set(8, 1);
  check(4, bits.get(8) === 1, "setting an already-set bit is idempotent");

  bits.set(3, 0);
  check(5, bits.get(3) === 0, "clearing an already-clear bit is idempotent");

  check(6, bits.byteCount() === 3, `20 bits use 3 bytes | Got: ${bits.byteCount()}`);

  let problem = expectThrows(() => bits.get(20), RangeError);
  check(7, problem === null, `get(20) throws RangeError (index out of bounds)${problem === null ? "" : ` | Got: ${problem}`}`);
  problem = expectThrows(() => bits.set(-1, 1), RangeError);
  check(8, problem === null, `set(-1, 1) throws RangeError (index out of bounds)${problem === null ? "" : ` | Got: ${problem}`}`);
  problem = expectThrows(() => bits.set(0, 2), RangeError);
  check(9, problem === null, `set(0, 2) throws RangeError (illegal value)${problem === null ? "" : ` | Got: ${problem}`}`);

  const empty = new BitArray(0);
  check(10, empty.size() === 0 && empty.byteCount() === 0, "size 0");

  // Extra Java cases: the sign bit of a byte (bit 7), a negative size, and a randomized comparison.
  const signBits = new BitArray(16);
  signBits.set(7, 1);
  signBits.set(15, 1);
  let signOk = signBits.get(7) === 1 && signBits.get(15) === 1 && signBits.get(6) === 0 && signBits.get(14) === 0;
  signBits.set(7, 0);
  signOk = signOk && signBits.get(7) === 0 && signBits.get(15) === 1;
  check(11, signOk, "bit 7 of a byte (the sign bit of a Java byte) sets, reads and clears correctly");

  problem = expectThrows(() => new BitArray(-1), RangeError);
  check(12, problem === null, `a negative size throws RangeError${problem === null ? "" : ` | Got: ${problem}`}`);

  const rng = new Random(88);
  const size = 1003;
  const subject = new BitArray(size);
  const oracle = new Array(size).fill(false);
  let bad = 0;
  for (let step = 0; step < 20_000; step++) {
    const i = rng.nextInt(size);
    if (rng.nextBoolean()) {
      const val = rng.nextInt(2);
      subject.set(i, val);
      oracle[i] = val === 1;
    } else if (subject.get(i) !== (oracle[i] ? 1 : 0)) {
      bad++;
    }
  }
  for (let i = 0; i < size; i++) {
    if (subject.get(i) !== (oracle[i] ? 1 : 0)) {
      bad++;
    }
  }
  check(13, bad === 0 && subject.byteCount() === 126, `20000 seeded random set/get operations match a boolean[] | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
