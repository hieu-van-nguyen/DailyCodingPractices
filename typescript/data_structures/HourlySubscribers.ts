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

export {};

class IllegalArgumentError extends Error {}

const INT64_MIN = -(2n ** 63n);
const INT64_MAX = 2n ** 63n - 1n;

/** Java Math.addExact for 64-bit longs: throws RangeError on overflow instead of wrapping. */
function addExact(a: bigint, b: bigint): bigint {
  const r = a + b;
  if (r < INT64_MIN || r > INT64_MAX) {
    throw new RangeError("long overflow");
  }
  return r;
}

/** Java Math.subtractExact for 64-bit longs: throws RangeError on overflow instead of wrapping. */
function subtractExact(a: bigint, b: bigint): bigint {
  const r = a - b;
  if (r < INT64_MIN || r > INT64_MAX) {
    throw new RangeError("long overflow");
  }
  return r;
}

/**
 * A Fenwick (binary indexed) tree over the 24 hours. Each tree slot holds the sum of a block of hours whose size
 * is the lowest set bit of the slot's index, so both an update and a prefix sum touch only O(log 24) slots; a
 * range query is the difference of two prefix sums. For only 24 hours a plain array would also be fast, but the
 * tree keeps both operations logarithmic if the number of buckets grows (for example minutes instead of hours).
 *
 * Counts are 64-bit longs held as bigint; arithmetic uses addExact/subtractExact, so an overflow throws
 * RangeError instead of silently wrapping (the Python integers are unbounded).
 *
 * Time Complexity: update(hour, value): O(log n); query(start, end): O(log n)
 * Space Complexity: O(n)
 */
class HourlySubscribers {
  static readonly HOURS: number = 24;

  private readonly size: number;
  private tree: bigint[];

  constructor(hours: number = HourlySubscribers.HOURS) {
    this.size = hours;
    this.tree = new Array<bigint>(hours + 1).fill(0n); // 1-based; slot 0 unused
  }

  /** Adds `value` to the given hour (0..23). */
  update(hour: number, value: bigint): void {
    this.validate(hour);
    let index = hour + 1;
    while (index <= this.size) {
      this.tree[index] = addExact(this.tree[index], value);
      index += index & -index;
    }
  }

  /** Total subscribers for hours start..end inclusive. */
  query(start: number, end: number): bigint {
    this.validate(start);
    this.validate(end);
    if (start > end) {
      throw new IllegalArgumentError("start must not be after end (no wrapping past midnight)");
    }
    return subtractExact(this.prefix(end + 1), this.prefix(start));
  }

  /** Resets every hour to 0 (the end-of-day reset). */
  clear(): void {
    this.tree = new Array<bigint>(this.size + 1).fill(0n);
  }

  /** Sum of the first `count` hours. */
  private prefix(count: number): bigint {
    let total = 0n;
    while (count > 0) {
      total = addExact(total, this.tree[count]);
      count -= count & -count;
    }
    return total;
  }

  private validate(hour: number): void {
    if (hour < 0 || hour >= this.size) {
      throw new IllegalArgumentError("hour must be between 0 and " + (this.size - 1));
    }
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

/** Seeded PRNG (stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  const subs = new HourlySubscribers();
  subs.update(3, 5n);
  subs.update(4, 2n);
  subs.update(3, 1n);
  let ok = subs.query(3, 3) === 6n && subs.query(3, 4) === 8n && subs.query(0, 23) === 8n && subs.query(5, 10) === 0n;
  check(1, ok, `updates accumulate and ranges are inclusive | Got: ${subs.query(3, 3)}, ${subs.query(3, 4)}, ${subs.query(0, 23)}`);

  subs.update(0, 1n);
  subs.update(23, 4n);
  ok = subs.query(0, 0) === 1n && subs.query(23, 23) === 4n && subs.query(0, 23) === 13n;
  check(2, ok, `the first and last hours work | Got: ${subs.query(0, 0)}, ${subs.query(23, 23)}, ${subs.query(0, 23)}`);

  subs.update(3, -2n);
  check(3, subs.query(3, 3) === 4n, `negative updates (corrections) | Expected: 4, Got: ${subs.query(3, 3)}`);

  subs.clear();
  check(4, subs.query(0, 23) === 0n, "clear() resets the whole day");

  const errors: string[] = [];
  const names = ["hour 24", "hour -1", "query with start > end", "query past 23"];
  const calls: Array<() => void> = [
    () => subs.update(24, 1n),
    () => subs.update(-1, 1n),
    () => subs.query(5, 2),
    () => subs.query(0, 24),
  ];
  for (let i = 0; i < calls.length; i++) {
    try {
      calls[i]();
      errors.push(names[i]);
    } catch (expected: unknown) {
      if (!(expected instanceof IllegalArgumentError)) {
        throw expected;
      }
      // rejected, as required
    }
  }
  check(5, errors.length === 0, `invalid hours and ranges throw IllegalArgumentException | Not rejected: [${errors.join(", ")}]`);

  const rng = mulberry32(62);
  const random = new HourlySubscribers();
  const reference: bigint[] = new Array<bigint>(24).fill(0n);
  const bad: string[] = [];
  for (let i = 0; i < 3000; i++) {
    if (rng() < 0.5) {
      const hour = nextInt(rng, 24);
      const value = BigInt(nextInt(rng, 26) - 5);
      random.update(hour, value);
      reference[hour] += value;
    } else {
      const start = nextInt(rng, 24);
      const end = start + nextInt(rng, 24 - start);
      let expected = 0n;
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
  let expectedRange = 0n;
  let expectedAll = 0n;
  for (let i = 0; i < 1000; i++) {
    wide.update(i, BigInt(i));
    expectedAll += BigInt(i);
    if (i >= 10 && i <= 19) {
      expectedRange += BigInt(i);
    }
  }
  check(7, wide.query(10, 19) === expectedRange && wide.query(0, 999) === expectedAll,
    "the same structure scales to 1000 buckets");

  // Extra Java case: values beyond the int range are fine, and a long overflow is reported, not wrapped.
  const huge = new HourlySubscribers();
  huge.update(5, 4_000_000_000n);
  huge.update(5, 4_000_000_000n);
  const sumOk = huge.query(5, 5) === 8_000_000_000n;
  let overflowThrown = false;
  try {
    huge.update(5, INT64_MAX);
  } catch (e: unknown) {
    overflowThrown = e instanceof RangeError;
  }
  check(8, sumOk && overflowThrown,
    "counts beyond the int range work; a long overflow throws ArithmeticException instead of wrapping");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
