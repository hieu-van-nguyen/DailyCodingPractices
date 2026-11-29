/*
 * This problem was asked by Triplebyte.
 *
 * Implement a data structure which carries out the following operations
 * without resizing the underlying array:
 *
 * add(value): Add a value to the set of values.
 * check(value): Check whether a value is in the set.
 * The check method may return occasional false positives (in other words,
 * incorrectly identifying an element as part of the set), but should always
 * correctly identify a true element.
 */

"use strict";

const crypto = require("node:crypto");

/** Rounds half to even, like Java's Math.rint and Python's round(). */
function rint(x) {
  const floor = Math.floor(x);
  const diff = x - floor;
  if (diff < 0.5) return floor;
  if (diff > 0.5) return floor + 1;
  return floor % 2 === 0 ? floor : floor + 1;
}

/**
 * A Bloom filter: a fixed array of `numBits` bits and `numHashes` hash functions. `add` sets
 * the bit at each of the value's hash positions; `check` answers true only if ALL of those bits are set. A
 * value that was added always finds its own bits set, so there are never false negatives; a value that was not
 * added may happen to find every one of its bits set by other values, which is the allowed occasional false
 * positive. The array never grows, and the memory is the same however many values are added (the false-positive
 * rate simply rises as it fills).
 *
 * The k positions come from ONE strong hash split into two numbers (double hashing:
 * position_i = h1 + i * h2 mod m). SHA-256 (truncated to 16 bytes) is used so that behaviour is the same
 * between runs. (The Python original uses blake2b, so the exact bit positions differ.)
 *
 * Values are keyed by their type and string form, so 1, 1n, "1" and [1] are four different
 * values. Anything with a stable String() form (numbers, bigints, strings, arrays of them, ...) works.
 *
 * add / check: O(numHashes) time, O(1) extra space.
 */
class BloomFilter {
  constructor(numBits, numHashes) {
    if (!Number.isInteger(numBits) || !Number.isInteger(numHashes) || numBits < 1 || numHashes < 1) {
      throw new RangeError("numBits and numHashes must be at least 1");
    }
    this._numBits = numBits;
    this._numHashes = numHashes;
    this.bits = new Uint8Array(Math.floor((numBits + 7) / 8));
    this._count = 0; // number of add() calls
  }

  /** Sizes the filter with the standard formulas: m = -n ln p / (ln 2)^2 bits, k = (m / n) ln 2 hashes. */
  static forCapacity(expectedItems, falsePositiveRate) {
    if (!Number.isInteger(expectedItems) || expectedItems < 1 || !(0 < falsePositiveRate && falsePositiveRate < 1)) {
      throw new RangeError("need expectedItems >= 1 and 0 < falsePositiveRate < 1");
    }
    const ln2 = Math.log(2);
    const bitCount = Math.ceil(-expectedItems * Math.log(falsePositiveRate) / (ln2 * ln2));
    if (bitCount > 2147483647 - 8) {
      throw new RangeError("filter would be too large");
    }
    const hashes = Math.max(1, rint(bitCount / expectedItems * ln2));
    return new BloomFilter(bitCount, Math.min(hashes, 2147483647));
  }

  numBits() {
    return this._numBits;
  }

  numHashes() {
    return this._numHashes;
  }

  /** Number of add() calls so far. */
  count() {
    return this._count;
  }

  _positions(value) {
    const typeName = Array.isArray(value) ? "Array" : typeof value;
    const key = typeName + ":" + String(value);
    const digest = crypto.createHash("sha256").update(key, "utf8").digest();
    const m = BigInt(this._numBits);
    const firstMod = Number(digest.readBigUInt64BE(0) % m);
    const stepMod = Number((digest.readBigUInt64BE(8) | 1n) % m); // odd, so it never gets stuck on a short cycle
    const result = new Array(this._numHashes);
    // position_i = (firstMod + i * stepMod) mod m, accumulated incrementally so every sum stays below 2^32.
    let position = firstMod;
    for (let i = 0; i < this._numHashes; i++) {
      result[i] = position;
      position = (position + stepMod) % this._numBits;
    }
    return result;
  }

  add(value) {
    for (const position of this._positions(value)) {
      this.bits[position >> 3] |= 1 << (position & 7);
    }
    this._count++;
  }

  /** True if the value may be in the set (never a false negative); false if it is definitely not. */
  check(value) {
    for (const position of this._positions(value)) {
      if (((this.bits[position >> 3] >> (position & 7)) & 1) === 0) {
        return false;
      }
    }
    return true;
  }

  /** Same as check, the counterpart of Python's `in` operator. */
  contains(value) {
    return this.check(value);
  }

  /** The theoretical chance that a value NOT in the set is reported present, given what was added so far. */
  expectedFalsePositiveRate() {
    return Math.pow(1 - Math.exp(-this._numHashes * this._count / this._numBits), this._numHashes);
  }

  bitsSet() {
    let total = 0;
    for (const b of this.bits) {
      let x = b;
      while (x) {
        total += x & 1;
        x >>= 1;
      }
    }
    return total;
  }
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextInt32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextDouble() {
    return this.nextInt32() / 4294967296;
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

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function runTests() {
  const empty = new BloomFilter(1024, 4);
  let anyPresent = false;
  for (let v = 0; v < 1000; v++) {
    anyPresent = empty.check(v) || anyPresent;
  }
  check(1, !anyPresent && empty.bitsSet() === 0, "a new filter reports nothing as present");

  let bloom = new BloomFilter(256, 3);
  for (const word of ["apple", "banana", "cherry"]) {
    bloom.add(word);
  }
  check(2, bloom.contains("apple") && bloom.contains("banana") && bloom.contains("cherry"),
    "values that were added are found");

  check(3, !bloom.check("durian"), "a value that was not added is (here) correctly absent");

  // JS has a single Number type, so Java's Double 1.0 is replaced by the BigInt 1n (a distinct type).
  bloom = new BloomFilter(2048, 3);
  bloom.add(1);
  check(4, bloom.check(1) && !bloom.check("1") && !bloom.check(1n) && !bloom.check([1]),
    "1, \"1\", 1n (stands in for 1.0) and [1] are different values");

  // Seeded PRNG: 40-bit random suffix built from two 20-bit draws instead of Random.nextLong().
  const rng = new Random(118);
  bloom = new BloomFilter(4096, 4);
  const items = [];
  for (let i = 0; i < 5000; i++) {
    items.push("user-" + (rng.nextInt(1 << 20) * (1 << 20) + rng.nextInt(1 << 20)));
  }
  for (const item of items) {
    bloom.add(item);
  }
  const missed = [];
  for (const item of items) {
    if (!bloom.check(item)) {
      missed.push(item);
    }
  }
  check(5, missed.length === 0,
    "no false negatives, even when the filter is badly overfilled (5000 values in 4096 bits) | Missed: "
    + "[" + missed.slice(0, 2).join(", ") + "]");

  bloom = new BloomFilter(64, 3);
  const storage = bloom.bits;
  const size = bloom.bits.length;
  for (let i = 0; i < 10000; i++) {
    bloom.add(i);
  }
  check(6, bloom.bits === storage && bloom.bits.length === size && size === 8,
    "the underlying array is never resized or replaced (" + size + " bytes before and after 10000 adds)");

  let allYes = true;
  for (let i = 2000; i < 3000; i++) {
    allYes = bloom.check(i) && allYes;
  }
  check(7, allYes && bloom.check("never added"),
    "a saturated filter says yes to everything: false positives are the price of the fixed size");

  bloom = BloomFilter.forCapacity(1000, 0.01);
  const members = [];
  for (let i = 0; i < 1000; i++) {
    members.push("member-" + i);
  }
  for (const member of members) {
    bloom.add(member);
  }
  const strangers = 20000;
  let falsePositives = 0;
  for (let i = 0; i < strangers; i++) {
    if (bloom.check("stranger-" + i)) {
      falsePositives++;
    }
  }
  const measured = falsePositives / strangers;
  const predicted = bloom.expectedFalsePositiveRate();
  let allMembers = true;
  for (const member of members) {
    allMembers = bloom.check(member) && allMembers;
  }
  const ok = allMembers && measured < 0.02 && Math.abs(measured - predicted) < 0.01;
  check(8, ok, "sized for 1000 values at 1%: " + bloom.numBits() + " bits, " + bloom.numHashes()
    + " hashes; measured false-positive rate " + measured.toFixed(4) + " vs predicted "
    + predicted.toFixed(4));

  const first = new BloomFilter(500, 3);
  const second = new BloomFilter(500, 3);
  for (let v = 0; v < 50; v++) {
    first.add(v);
    second.add(v);
  }
  check(9, first.bits.length === second.bits.length && first.bits.every((b, i) => b === second.bits[i]),
    "the same adds give the same bits in every run (hashing is not randomised)");

  const errors = [];
  const badSizes = [[0, 3], [10, 0]];
  for (const sizes of badSizes) {
    if (!throwsError(() => new BloomFilter(sizes[0], sizes[1]), RangeError)) {
      errors.push("[" + sizes.join(", ") + "]");
    }
  }
  const badItems = [0, 10, 10];
  const badRates = [0.01, 0, 1];
  for (let i = 0; i < badItems.length; i++) {
    if (!throwsError(() => BloomFilter.forCapacity(badItems[i], badRates[i]), RangeError)) {
      errors.push("(" + badItems[i] + ", " + badRates[i] + ")");
    }
  }
  if (!throwsError(() => BloomFilter.forCapacity(10, NaN), RangeError)) {
    errors.push("NaN rate");
  }
  check(10, errors.length === 0, "invalid sizes raise IllegalArgumentException | Accepted: [" + errors.join(", ") + "]");

  if (failures > 0) process.exitCode = 1;
}

runTests();
