/*
 * This problem was asked by Dropbox.
 *
 * Create an algorithm to efficiently compute the approximate median of a list
 * of numbers.
 *
 * More precisely, given an unordered list of N numbers, find an element whose
 * rank is between N / 4 and 3 * N / 4, with a high level of certainty, in
 * less than O(N) time.
 */

"use strict";

/** Default comparator for comparable values (numbers or strings). */
function compareValues(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Default generator: Math.random based (unseeded), exposing nextInt(bound) like java.util.Random. */
const defaultRandom = {
  nextInt(bound) {
    return Math.floor(Math.random() * bound);
  },
};

/** Lists may be plain arrays or objects with size() / get(index) (see CountingList in the tests). */
function sizeOf(list) {
  return Array.isArray(list) ? list.length : list.size();
}

function getAt(list, index) {
  return Array.isArray(list) ? list[index] : list.get(index);
}

/**
 * How many random elements to sample so that the sample's median fails to land in the middle half of the data
 * with probability at most failureProbability.
 *
 * A sample median has rank below N/4 only if at least half the samples (s/2 of s) come from the lowest N/4
 * elements; each sample does so independently with probability 1/4. Hoeffding's inequality bounds that by
 * exp(-2 s (1/4)^2) = exp(-s/8), and the same for the top side, so the total failure chance is at most
 * 2 exp(-s/8). Solving for s gives s >= 8 ln(2 / failureProbability). The bound does not depend on N at
 * all. The result is rounded up to an odd number so the sample has a single middle element.
 *
 * The probability must be strictly between 0 and 1 (NaN included), otherwise RangeError.
 */
function sampleSize(failureProbability) {
  if (!(failureProbability > 0 && failureProbability < 1)) {
    throw new RangeError("failureProbability must be strictly between 0 and 1");
  }
  const size = Math.ceil(8 * Math.log(2 / failureProbability));
  return size % 2 === 0 ? size + 1 : size;
}

/**
 * Pick a fixed number of elements uniformly at random, with replacement, and return the median of that small
 * sample. With the sample size from sampleSize the returned element's rank is between N/4 and 3N/4
 * with probability at least 1 - failureProbability. For the default of one in a million that is 117 samples:
 * reading 117 elements and sorting them is O(1) in N, i.e. less than O(N), which an exact median (needing a
 * pass over everything) cannot be.
 *
 * If the list is no longer than the sample would be, the exact (lower) median is returned instead
 * (sampling would not save anything). The list is never modified. rng supplies the random positions
 * (a seeded generator gives reproducible runs). The list must not be empty (RangeError).
 *
 * Overloads (like the Java ones): approximateMedian(numbers), approximateMedian(numbers, rng),
 * approximateMedian(numbers, failureProbability, rng). The default failure probability is one in a million.
 *
 * Time Complexity: O(s log s) with s the sample size: independent of N
 * Space Complexity: O(s)
 */
function approximateMedian(numbers, failureProbability = 1e-6, rng = defaultRandom) {
  if (typeof failureProbability !== "number") {
    rng = failureProbability; // approximateMedian(numbers, rng)
    failureProbability = 1e-6;
  }
  const n = sizeOf(numbers);
  if (n === 0) {
    throw new RangeError("cannot take the median of an empty list");
  }
  const size = sampleSize(failureProbability);
  if (n <= size) {
    const copy = [];
    for (let i = 0; i < n; i++) {
      copy.push(getAt(numbers, i));
    }
    copy.sort(compareValues);
    return copy[Math.trunc((n - 1) / 2)];
  }
  const sample = [];
  for (let i = 0; i < size; i++) {
    sample.push(getAt(numbers, rng.nextInt(n)));
  }
  sample.sort(compareValues);
  return sample[Math.trunc(size / 2)];
}

/**
 * The positions (1-based, in sorted order) that value can occupy: from (count of smaller elements + 1)
 * to (count of elements <= value), returned as [low, high]. With ties an element covers several ranks; it
 * counts as "in the middle half" if any of them is.
 */
function rankRange(numbers, value) {
  let smaller = 0;
  let atMost = 0;
  for (const x of numbers) {
    const cmp = compareValues(x, value);
    if (cmp < 0) {
      smaller++;
    }
    if (cmp <= 0) {
      atMost++;
    }
  }
  return [smaller + 1, atMost];
}

/** True if some rank of value lies in [N/4, 3N/4]. */
function isApproximateMedian(numbers, value) {
  const range = rankRange(numbers, value);
  const n = numbers.length;
  return range[0] <= (3 * n) / 4.0 && range[1] >= n / 4.0;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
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

  /** Fisher-Yates shuffle in place (like Collections.shuffle). */
  shuffle(list) {
    for (let i = list.length; i > 1; i--) {
      const j = this.nextInt(i);
      [list[i - 1], list[j]] = [list[j], list[i - 1]];
    }
  }
}

/** Wraps a list and counts how many elements are read through get(). */
class CountingList {
  constructor(data) {
    this.data = data;
    this.reads = 0;
  }

  size() {
    return this.data.length;
  }

  get(index) {
    this.reads++;
    return this.data[index];
  }
}

function range(n) {
  return Array.from({ length: n }, (_, i) => i);
}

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

function runTests() {
  const ps = [0.5, 0.1, 1e-3, 1e-6, 1e-12];
  const sizes = [];
  let sortedOdd = true;
  for (const p of ps) {
    sizes.push(sampleSize(p));
  }
  for (let i = 0; i < sizes.length; i++) {
    sortedOdd = sortedOdd && sizes[i] % 2 === 1 && (i === 0 || sizes[i - 1] <= sizes[i]);
  }
  check(
    1,
    sizes[3] === 117 && sortedOdd,
    `the sample size grows slowly as the allowed failure shrinks (odd, 117 for one in a million) | Got: [${sizes.join(", ")}]`
  );

  check(
    2,
    approximateMedian([5]) === 5 && approximateMedian([3, 1, 2]) === 2 && approximateMedian([4, 1, 3, 2]) === 2,
    "short lists get the exact (lower) median"
  );

  check(3, throwsError(() => approximateMedian([]), RangeError), "an empty list raises RangeError");

  const errors = [];
  for (const p of [0, 1, -0.5, 2, NaN]) {
    if (!throwsError(() => sampleSize(p), RangeError)) {
      errors.push(p);
    }
  }
  check(4, errors.length === 0, `a failure probability outside (0, 1) raises RangeError | Accepted: [${errors.join(", ")}]`);

  const rng = new SeededRandom(134);
  const numbers = range(10000);
  rng.shuffle(numbers);
  const original = numbers.slice();
  let misses5 = 0;
  for (let i = 0; i < 2000; i++) {
    if (!isApproximateMedian(numbers, approximateMedian(numbers, rng))) {
      misses5++;
    }
  }
  check(
    5,
    misses5 === 0 && arraysEqual(numbers, original),
    "2000 seeded runs on 10000 numbers at the default 1e-6 failure rate: every answer has a rank in " +
      `[N/4, 3N/4] (${misses5} misses), and the list is untouched`
  );

  // A loose guarantee (failure up to 20%) really does fail sometimes, but never more often than promised.
  const loose = 0.2;
  const trials = 4000;
  let misses = 0;
  for (let i = 0; i < trials; i++) {
    if (!isApproximateMedian(numbers, approximateMedian(numbers, loose, rng))) {
      misses++;
    }
  }
  const missRate = misses / trials;
  check(
    6,
    missRate <= loose,
    `with the failure bound loosened to ${loose} (${sampleSize(loose)} samples) the measured miss rate ${missRate.toFixed(4)} ` +
      "stays within the promised bound"
  );

  const small = new CountingList(range(10000));
  const large = new CountingList(range(2000000));
  approximateMedian(small, rng);
  approximateMedian(large, rng);
  check(
    7,
    small.reads === large.reads && large.reads === sampleSize(1e-6),
    `the number of elements read does not depend on N: ${small.reads} reads for 10000 elements and ${large.reads} for 2 million`
  );

  const skewed = new Array(9000).fill(0).concat(range(1001).slice(1, 1001));
  rng.shuffle(skewed);
  let ok = true;
  for (let i = 0; i < 300; i++) {
    ok = ok && isApproximateMedian(skewed, approximateMedian(skewed, rng));
  }
  check(8, ok, "heavily duplicated data (90% zeros): the value returned still occupies a rank in the middle half");

  const sortedInput = range(100000);
  ok = true;
  for (let i = 0; i < 300; i++) {
    ok = ok && isApproximateMedian(sortedInput, approximateMedian(sortedInput, rng));
  }
  check(9, ok, "already-sorted input works as well (the sampling is random, not positional)");

  ok = arraysEqual(rankRange([1, 2, 2, 2, 5], 2), [2, 4]) && !isApproximateMedian(range(8), 0) && isApproximateMedian(range(8), 3);
  check(
    10,
    ok,
    "the rank helpers: a tied value spans ranks 2-4, and the minimum of 8 numbers " +
      "(rank 1 < N/4 = 2) is not an approximate median"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
