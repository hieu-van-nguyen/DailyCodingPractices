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

import { createHash } from "node:crypto";

/**
 * A double-precision value that stays distinct from the integer of the same numeric value
 * (JavaScript has one number type, so Java's `1.0` needs a wrapper to differ from `1`).
 */
class Float64 {
  readonly value: number;

  constructor(value: number) {
    this.value = value;
  }

  toString(): string {
    return Number.isInteger(this.value) ? this.value.toFixed(1) : String(this.value);
  }
}

/** Text of a value in the style of Java's toString(): lists print as [1, 2]. */
function textOf(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(textOf).join(", ")}]`;
  }
  return String(value);
}

/** Type name used to key a value, standing in for Java's class name. */
function typeNameOf(value: unknown): string {
  if (Array.isArray(value)) {
    return "Array";
  }
  if (value instanceof Float64) {
    return "Float64";
  }
  return typeof value;
}

/** Math.rint: rounds halves to even, like Python's round(). */
function rint(x: number): number {
  const floor = Math.floor(x);
  const diff = x - floor;
  if (diff < 0.5) {
    return floor;
  }
  if (diff > 0.5) {
    return floor + 1;
  }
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
 * Values are keyed by their type and string form, so `1`, `new Float64(1)`, `"1"` and `[1]` are four
 * different values. Anything with a stable String() form (numbers, strings, lists of them, ...) works.
 *
 * add / check: O(numHashes) time, O(1) extra space.
 */
class BloomFilter {
  private readonly bitCapacity: number;
  private readonly hashCount: number;
  readonly bits: Uint8Array; // exposed (read-only reference) so the tests can inspect the storage
  private addCount = 0; // number of add() calls

  constructor(numBits: number, numHashes: number) {
    if (!Number.isInteger(numBits) || !Number.isInteger(numHashes) || numBits < 1 || numHashes < 1) {
      throw new Error("numBits and numHashes must be at least 1");
    }
    this.bitCapacity = numBits;
    this.hashCount = numHashes;
    this.bits = new Uint8Array(Math.floor((numBits + 7) / 8));
  }

  /** Sizes the filter with the standard formulas: m = -n ln p / (ln 2)^2 bits, k = (m / n) ln 2 hashes. */
  static forCapacity(expectedItems: number, falsePositiveRate: number): BloomFilter {
    if (!Number.isInteger(expectedItems) || expectedItems < 1 || !(0 < falsePositiveRate && falsePositiveRate < 1)) {
      throw new Error("need expectedItems >= 1 and 0 < falsePositiveRate < 1");
    }
    const ln2 = Math.log(2);
    const bitCount = Math.ceil((-expectedItems * Math.log(falsePositiveRate)) / (ln2 * ln2));
    if (bitCount > 2147483647 - 8) {
      throw new Error("filter would be too large");
    }
    // rint rounds halves to even, like Python's round().
    const hashes = Math.max(1, rint((bitCount / expectedItems) * ln2));
    return new BloomFilter(bitCount, Math.min(hashes, 2147483647));
  }

  numBits(): number {
    return this.bitCapacity;
  }

  numHashes(): number {
    return this.hashCount;
  }

  /** Number of add() calls so far. */
  count(): number {
    return this.addCount;
  }

  private positions(value: unknown): number[] {
    const key = `${typeNameOf(value)}:${textOf(value)}`;
    const digest = createHash("sha256").update(key, "utf8").digest();
    const m = BigInt(this.bitCapacity);
    const firstMod = digest.readBigUInt64BE(0) % m;
    const stepMod = (digest.readBigUInt64BE(8) | 1n) % m; // odd, so it never gets stuck on a short cycle
    const result: number[] = new Array<number>(this.hashCount);
    for (let i = 0; i < this.hashCount; i++) {
      // both factors < 2^31, so the product fits comfortably in a bigint (and in Java's long)
      result[i] = Number((firstMod + (BigInt(i) % m) * stepMod) % m);
    }
    return result;
  }

  add(value: unknown): void {
    for (const position of this.positions(value)) {
      this.bits[position >> 3] |= 1 << (position & 7);
    }
    this.addCount++;
  }

  /** True if the value may be in the set (never a false negative); false if it is definitely not. */
  check(value: unknown): boolean {
    for (const position of this.positions(value)) {
      if (((this.bits[position >> 3] >> (position & 7)) & 1) === 0) {
        return false;
      }
    }
    return true;
  }

  /** Same as `check`, the counterpart of Python's `in` operator. */
  contains(value: unknown): boolean {
    return this.check(value);
  }

  /** The theoretical chance that a value NOT in the set is reported present, given what was added so far. */
  expectedFalsePositiveRate(): number {
    return Math.pow(1 - Math.exp((-this.hashCount * this.addCount) / this.bitCapacity), this.hashCount);
  }

  bitsSet(): number {
    let total = 0;
    for (const b of this.bits) {
      let x = b;
      while (x !== 0) {
        total += x & 1;
        x >>= 1;
      }
    }
    return total;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** mulberry32 PRNG returning values in [0, 1); the stream differs from Java's Random. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A pseudo-random 40-bit non-negative integer (below 2^53, so exact as a number). */
function next40Bits(rng: () => number): number {
  return Math.floor(rng() * 2 ** 40);
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

/** Java Double.toString-style text for the rates in the error list. */
function javaDouble(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

function main(): void {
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
  check(
    2,
    bloom.contains("apple") && bloom.contains("banana") && bloom.contains("cherry"),
    "values that were added are found",
  );

  check(3, !bloom.check("durian"), "a value that was not added is (here) correctly absent");

  bloom = new BloomFilter(2048, 3);
  bloom.add(1);
  check(
    4,
    bloom.check(1) && !bloom.check("1") && !bloom.check(new Float64(1)) && !bloom.check([1]),
    '1, "1", 1.0 and [1] are different values',
  );

  const rng = mulberry32(118);
  bloom = new BloomFilter(4096, 4);
  const items: string[] = [];
  for (let i = 0; i < 5000; i++) {
    items.push(`user-${next40Bits(rng)}`);
  }
  for (const item of items) {
    bloom.add(item);
  }
  const missed: string[] = [];
  for (const item of items) {
    if (!bloom.check(item)) {
      missed.push(item);
    }
  }
  check(
    5,
    missed.length === 0,
    `no false negatives, even when the filter is badly overfilled (5000 values in 4096 bits) | Missed: [${missed.slice(0, 2).join(", ")}]`,
  );

  bloom = new BloomFilter(64, 3);
  const storage = bloom.bits;
  const size = bloom.bits.length;
  for (let i = 0; i < 10_000; i++) {
    bloom.add(i);
  }
  check(
    6,
    bloom.bits === storage && bloom.bits.length === size && size === 8,
    `the underlying array is never resized or replaced (${size} bytes before and after 10000 adds)`,
  );

  let allYes = true;
  for (let i = 2000; i < 3000; i++) {
    allYes = bloom.check(i) && allYes;
  }
  check(
    7,
    allYes && bloom.check("never added"),
    "a saturated filter says yes to everything: false positives are the price of the fixed size",
  );

  bloom = BloomFilter.forCapacity(1000, 0.01);
  const members: string[] = [];
  for (let i = 0; i < 1000; i++) {
    members.push(`member-${i}`);
  }
  for (const member of members) {
    bloom.add(member);
  }
  const strangers = 20_000;
  let falsePositives = 0;
  for (let i = 0; i < strangers; i++) {
    if (bloom.check(`stranger-${i}`)) {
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
  check(
    8,
    ok,
    `sized for 1000 values at 1%: ${bloom.numBits()} bits, ${bloom.numHashes()} hashes; measured false-positive rate ${measured.toFixed(4)} vs predicted ${predicted.toFixed(4)}`,
  );

  const first = new BloomFilter(500, 3);
  const second = new BloomFilter(500, 3);
  for (let v = 0; v < 50; v++) {
    first.add(v);
    second.add(v);
  }
  check(
    9,
    sameBytes(first.bits, second.bits),
    "the same adds give the same bits in every run (hashing is not randomised)",
  );

  const errors: string[] = [];
  const badSizes: [number, number][] = [
    [0, 3],
    [10, 0],
  ];
  for (const sizes of badSizes) {
    try {
      new BloomFilter(sizes[0], sizes[1]);
      errors.push(`[${sizes[0]}, ${sizes[1]}]`);
    } catch (expected: unknown) {
      // expected
    }
  }
  const badItems = [0, 10, 10];
  const badRates = [0.01, 0, 1];
  for (let i = 0; i < badItems.length; i++) {
    try {
      BloomFilter.forCapacity(badItems[i], badRates[i]);
      errors.push(`(${badItems[i]}, ${javaDouble(badRates[i])})`);
    } catch (expected: unknown) {
      // expected
    }
  }
  try {
    BloomFilter.forCapacity(10, Number.NaN);
    errors.push("NaN rate");
  } catch (expected: unknown) {
    // expected
  }
  check(10, errors.length === 0, `invalid sizes raise IllegalArgumentException | Accepted: [${errors.join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
