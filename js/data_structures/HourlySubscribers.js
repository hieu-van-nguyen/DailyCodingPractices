/*
 * This problem was asked by Twitter.
 *
 * You are given an array of length 24, where each element represents the
 * number of new subscribers during the corresponding hour. Implement a data
 * structure that efficiently supports the following:
 *
 * update(hour: int, value: int): Increment the element at index hour by
 * value.
 * query(start: int, end: int): Retrieve the number of subscribers that have
 * signed up between start and end (inclusive).
 *
 * You can assume that all values get cleared at the end of the day, and
 * that you will not be asked for start and end values that wrap around
 * midnight
 */

"use strict";

const HOURS = 24;

/** Number addition that throws RangeError (Java: ArithmeticException) if the result leaves the safe-integer range. */
function addExact(a, b) {
  const sum = a + b;
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || !Number.isSafeInteger(sum)) {
    throw new RangeError("integer overflow");
  }
  return sum;
}

function subtractExact(a, b) {
  return addExact(a, -b);
}

/**
 * A Fenwick (binary indexed) tree over the 24 hours. Each tree slot holds the sum of a block of hours whose size
 * is the lowest set bit of the slot's index, so both an update and a prefix sum touch only O(log 24) slots; a
 * range query is the difference of two prefix sums. For only 24 hours a plain array would also be fast, but the
 * tree keeps both operations logarithmic if the number of buckets grows (for example minutes instead of hours).
 *
 * Counts are Numbers; arithmetic is checked against the safe-integer range (2^53 - 1, standing in for Java's
 * Math.*Exact on longs), so an overflow throws RangeError instead of silently losing precision (the Python
 * integers are unbounded).
 *
 * Time Complexity: update(hour, value): O(log n); query(start, end): O(log n)
 * Space Complexity: O(n)
 */
class HourlySubscribers {
  constructor(hours = HOURS) {
    this.size = hours;
    this.tree = new Array(hours + 1).fill(0); // 1-based; slot 0 unused
  }

  /** Adds `value` to the given hour (0..23). */
  update(hour, value) {
    this._check(hour);
    let index = hour + 1;
    while (index <= this.size) {
      this.tree[index] = addExact(this.tree[index], value);
      index += index & -index;
    }
  }

  /** Total subscribers for hours start..end inclusive. */
  query(start, end) {
    this._check(start);
    this._check(end);
    if (start > end) {
      throw new RangeError("start must not be after end (no wrapping past midnight)");
    }
    return subtractExact(this._prefix(end + 1), this._prefix(start));
  }

  /** Resets every hour to 0 (the end-of-day reset). */
  clear() {
    this.tree = new Array(this.size + 1).fill(0);
  }

  /** Sum of the first `count` hours. */
  _prefix(count) {
    let total = 0;
    while (count > 0) {
      total = addExact(total, this.tree[count]);
      count -= count & -count;
    }
    return total;
  }

  _check(hour) {
    if (!Number.isInteger(hour) || hour < 0 || hour >= this.size) {
      throw new RangeError(`hour must be between 0 and ${this.size - 1}`);
    }
  }
}

HourlySubscribers.HOURS = HOURS;

// --- Test Suite ---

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

function runTests() {
  const subs = new HourlySubscribers();
  subs.update(3, 5);
  subs.update(4, 2);
  subs.update(3, 1);
  let ok = subs.query(3, 3) === 6 && subs.query(3, 4) === 8 && subs.query(0, 23) === 8 && subs.query(5, 10) === 0;
  check(1, ok, `updates accumulate and ranges are inclusive | Got: ${subs.query(3, 3)}, ${subs.query(3, 4)}, ${subs.query(0, 23)}`);

  subs.update(0, 1);
  subs.update(23, 4);
  ok = subs.query(0, 0) === 1 && subs.query(23, 23) === 4 && subs.query(0, 23) === 13;
  check(2, ok, `the first and last hours work | Got: ${subs.query(0, 0)}, ${subs.query(23, 23)}, ${subs.query(0, 23)}`);

  subs.update(3, -2);
  check(3, subs.query(3, 3) === 4, `negative updates (corrections) | Expected: 4, Got: ${subs.query(3, 3)}`);

  subs.clear();
  check(4, subs.query(0, 23) === 0, "clear() resets the whole day");

  const errors = [];
  const names = ["hour 24", "hour -1", "query with start > end", "query past 23"];
  const calls = [
    () => subs.update(24, 1),
    () => subs.update(-1, 1),
    () => subs.query(5, 2),
    () => subs.query(0, 24),
  ];
  for (let i = 0; i < calls.length; i++) {
    if (!throwsError(calls[i], RangeError)) {
      errors.push(names[i]);
    }
  }
  check(5, errors.length === 0, `invalid hours and ranges throw RangeError | Not rejected: [${errors.join(", ")}]`);

  const rng = new Random(62);
  const random = new HourlySubscribers();
  const reference = new Array(24).fill(0);
  const bad = [];
  for (let i = 0; i < 3000; i++) {
    if (rng.nextDouble() < 0.5) {
      const hour = rng.nextInt(24);
      const value = rng.nextInt(26) - 5;
      random.update(hour, value);
      reference[hour] += value;
    } else {
      const start = rng.nextInt(24);
      const end = start + rng.nextInt(24 - start);
      let expected = 0;
      for (let h = start; h <= end; h++) {
        expected += reference[h];
      }
      if (random.query(start, end) !== expected) {
        bad.push(`(${start}, ${end})`);
      }
    }
  }
  check(6, bad.length === 0, `3000 seeded random operations match a plain array | Bad: [${bad.join(", ")}]`);

  const wide = new HourlySubscribers(1000);
  let expectedRange = 0;
  let expectedAll = 0;
  for (let i = 0; i < 1000; i++) {
    wide.update(i, i);
    expectedAll += i;
    if (i >= 10 && i <= 19) {
      expectedRange += i;
    }
  }
  check(7, wide.query(10, 19) === expectedRange && wide.query(0, 999) === expectedAll,
    "the same structure scales to 1000 buckets");

  // Extra Java case: values beyond the int range are fine, and an overflow is reported, not wrapped.
  // (Number.MAX_SAFE_INTEGER stands in for Long.MAX_VALUE: the overflow limit here is 2^53 - 1.)
  const huge = new HourlySubscribers();
  huge.update(5, 4_000_000_000);
  huge.update(5, 4_000_000_000);
  const sumOk = huge.query(5, 5) === 8_000_000_000;
  const overflowThrown = throwsError(() => huge.update(5, Number.MAX_SAFE_INTEGER), RangeError);
  check(8, sumOk && overflowThrown,
    "counts beyond the int range work; an overflow throws RangeError instead of wrapping");

  if (failures > 0) process.exitCode = 1;
}

runTests();
