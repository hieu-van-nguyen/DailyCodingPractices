/*
 * This problem was asked by Amazon.
 *
 * Given an array of a million integers between zero and a billion, out of
 * order, how can you efficiently sort it? Assume that you cannot store an
 * array of a billion elements in memory.
 */

"use strict";

/**
 * LSD (least significant digit) radix sort. A direct counting sort would need a table with one slot per possible
 * value, a billion of them, which is exactly what the prompt rules out. Instead, split every number into digits
 * of `bitsPerPass` bits (default 15) and sort by one digit at a time, least significant first, each pass with a
 * small bucket table (2^15 = 32768 buckets) and keeping the previous order among equal digits (stability is what
 * makes the passes combine into a full sort). Numbers below a billion need 30 bits, so two passes of 15 bits
 * suffice; the number of passes adapts to the largest value present. Each pass is a stable counting sort (bucket
 * counts, prefix offsets, then a stable scatter into a second array).
 *
 * Cost for n numbers below 2^b: about ceil(b / bitsPerPass) passes of O(n + 2^bitsPerPass), i.e. O(n) for a
 * fixed range, versus O(n log n) for a comparison sort. Memory is O(n + 2^bitsPerPass), nowhere near a billion.
 * (A comparison sort such as Array.prototype.sort is also fine at a million elements; radix sort shows how to
 * exploit the bounded range. For data too big for memory one would sort chunks and merge them.)
 *
 * Returns a new sorted array; the input is not modified. Negative numbers throw RangeError, as
 * does bitsPerPass < 1. Because the table has 2^bitsPerPass slots, bitsPerPass above 30 is also rejected with
 * RangeError (in Python the value is unbounded; here 32-bit ints keep it within a sane table size).
 *
 * Time Complexity: O(passes * (n + 2^bitsPerPass))
 * Space Complexity: O(n + 2^bitsPerPass)
 */
function radixSort(nums, bitsPerPass = 15) {
  for (const x of nums) {
    if (x < 0) {
      throw new RangeError("numbers must be non-negative");
    }
  }
  if (bitsPerPass < 1) {
    throw new RangeError("bitsPerPass must be at least 1");
  }
  if (bitsPerPass > 30) {
    throw new RangeError("bitsPerPass must be at most 30");
  }

  let result = nums.slice();
  if (result.length < 2) {
    return result;
  }

  const mask = (1 << bitsPerPass) - 1;
  let largest = 0;
  for (const x of result) {
    largest = Math.max(largest, x);
  }
  let scratch = new Array(result.length).fill(0);
  let shift = 0;
  // Note: JS `>>` takes its shift count mod 32, so shifts of 32+ must stop the loop explicitly
  // (Java used a long here, where a large shift correctly yields 0).
  while (shift < 32 && largest >>> shift !== 0) {
    const offsets = new Int32Array(mask + 2);
    for (let k = 0; k < result.length; k++) {
      offsets[((result[k] >>> shift) & mask) + 1]++;
    }
    for (let b = 0; b <= mask; b++) {
      offsets[b + 1] += offsets[b];
    }
    for (let k = 0; k < result.length; k++) {
      const x = result[k];
      scratch[offsets[(x >>> shift) & mask]++] = x;
    }
    const tmp = result;
    result = scratch;
    scratch = tmp;
    shift += bitsPerPass;
  }
  return result;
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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function fmt(a) {
  return `[${a.join(", ")}]`;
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

function runTests() {
  const inputs = [
    [],
    [5],
    [3, 1, 2],
    [0, 0, 0],
    [1000000000, 0, 999999999, 1],
    [2, 2, 1, 1, 3, 3],
    [32768, 1, 32767, 65536, 32769], // digit boundaries at 2^15
  ];
  const expected = [
    [],
    [5],
    [1, 2, 3],
    [0, 0, 0],
    [0, 1, 999999999, 1000000000],
    [1, 1, 2, 2, 3, 3],
    [1, 32767, 32768, 32769, 65536],
  ];

  let number = 0;
  for (let c = 0; c < inputs.length; c++) {
    number++;
    const snapshot = inputs[c].slice();
    const result = radixSort(inputs[c]);
    check(
      number,
      arraysEqual(result, expected[c]) && arraysEqual(inputs[c], snapshot),
      `nums=${fmt(inputs[c])} | Expected: ${fmt(expected[c])}, Got: ${fmt(result)}`
    );
  }

  const rng = new Random(71);

  number++;
  const bad = [];
  for (const bits of [1, 3, 8, 15, 16]) {
    const data = new Array(3000);
    for (let i = 0; i < data.length; i++) {
      data[i] = rng.nextInt(1000000001);
    }
    const sorted = data.slice().sort((a, b) => a - b);
    if (!arraysEqual(radixSort(data, bits), sorted)) {
      bad.push(bits);
    }
  }
  check(number, bad.length === 0, `the result does not depend on the digit size (1, 3, 8, 15 and 16 bits) | Bad: ${fmt(bad)}`);

  number++;
  const data = new Array(1000000);
  for (let i = 0; i < data.length; i++) {
    data[i] = rng.nextInt(1000000001);
  }
  const started = process.hrtime.bigint();
  const result = radixSort(data);
  const elapsed = Number(process.hrtime.bigint() - started) / 1e9;
  const sorted = data.slice().sort((a, b) => a - b);
  const ok = arraysEqual(result, sorted) && elapsed < 10;
  check(number, ok, `one million integers up to a billion, equal to the built-in sort | Radix took ${elapsed.toFixed(2)}s`);

  number++;
  check(number, throwsError(() => radixSort([3, -1]), RangeError), "negative number raises IllegalArgumentException (RangeError)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
