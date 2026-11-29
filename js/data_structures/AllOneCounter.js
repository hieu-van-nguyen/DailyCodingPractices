/*
 * This problem was asked by Dropbox.
 *
 * Create a data structure that performs all the following operations in O(1)
 * time:
 *
 * plus: Add a key with value 1. If the key already exists, increment its value
 * by one.
 * minus: Decrement the value of a key. If the key's value is currently 1, remove
 * it.
 * getMax: Return a key with the highest value.
 * getMin: Return a key with the lowest value.
 */

"use strict";

/** Raised by minus() on a missing key (Java: NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

class Entry {
  constructor(key) {
    this.key = key;
    this.bucket = null;
    this.prev = null;
    this.next = null;
  }
}

class Bucket {
  constructor(count) {
    this.count = count;
    this.head = null; // one entry of a circular list of the keys with this count
    this.prev = null;
    this.next = null;
  }
}

/**
 * A hash map from key to its entry, plus a doubly linked list of buckets kept in strictly increasing order of
 * count. Each bucket owns a circular doubly linked list of the keys that currently have that count. The lowest
 * bucket holds the minimum keys and the highest bucket the maximum ones, so getMax and getMin just read the end
 * buckets.
 *
 * plus: the key moves from its bucket (count c) to the neighbouring bucket with count c + 1, which is created
 * right after it if it does not exist. minus: symmetric, to c - 1 (a key at 1 is deleted). Empty buckets are
 * unlinked immediately, so the list never contains one. Every step is a constant number of pointer changes: no
 * sets or maps are iterated, so the O(1) bound is genuine, not just amortised (hash map operations are expected
 * O(1)).
 *
 * A missing key reads as 0; minus on a missing key throws NoSuchElementError; getMax and getMin
 * return null when the structure is empty.
 *
 * Time Complexity: O(1) per operation
 * Space Complexity: O(k) for k distinct keys
 */
class AllOneCounter {
  constructor() {
    this.entries = new Map();
    this.low = new Bucket(0); // sentinels; real counts start at 1
    this.high = new Bucket(0);
    this.low.next = this.high;
    this.high.prev = this.low;
  }

  // --- linked-list plumbing ---

  _insertBucketAfter(bucket, count) {
    const created = new Bucket(count);
    created.prev = bucket;
    created.next = bucket.next;
    bucket.next.prev = created;
    bucket.next = created;
    return created;
  }

  _attach(entry, bucket) {
    entry.bucket = bucket;
    if (bucket.head === null) {
      entry.prev = entry;
      entry.next = entry;
      bucket.head = entry;
    } else {
      const tail = bucket.head.prev;
      entry.next = bucket.head;
      entry.prev = tail;
      tail.next = entry;
      bucket.head.prev = entry;
    }
  }

  _detach(entry) {
    const bucket = entry.bucket;
    if (entry.next === entry) { // the only key: the bucket disappears
      bucket.head = null;
      bucket.prev.next = bucket.next;
      bucket.next.prev = bucket.prev;
    } else {
      entry.prev.next = entry.next;
      entry.next.prev = entry.prev;
      if (bucket.head === entry) {
        bucket.head = entry.next;
      }
    }
    entry.bucket = null;
    entry.prev = null;
    entry.next = null;
  }

  // --- public operations ---

  /** Adds the key with value 1, or increments its value by one if it already exists. */
  plus(key) {
    let entry = this.entries.get(key);
    if (entry === undefined) {
      entry = new Entry(key);
      this.entries.set(key, entry);
      let bucket = this.low.next;
      if (bucket.count !== 1) { // also true when that is the high sentinel (count 0)
        bucket = this._insertBucketAfter(this.low, 1);
      }
      this._attach(entry, bucket);
      return;
    }
    const old = entry.bucket;
    let target = old.next;
    if (target.count !== old.count + 1) { // the high sentinel has count 0, so it never matches
      target = this._insertBucketAfter(old, old.count + 1);
    }
    this._detach(entry);
    this._attach(entry, target);
  }

  /** Decrements the value of the key, removing it if its value is currently 1. Throws if the key is absent. */
  minus(key) {
    const entry = this.entries.get(key);
    if (entry === undefined) {
      throw new NoSuchElementError(String(key));
    }
    const old = entry.bucket;
    if (old.count === 1) {
      this._detach(entry);
      this.entries.delete(key);
      return;
    }
    let target = old.prev;
    if (target.count !== old.count - 1) { // the low sentinel has count 0, never equal to count - 1 >= 1
      target = this._insertBucketAfter(old.prev, old.count - 1);
    }
    this._detach(entry);
    this._attach(entry, target);
  }

  /** A key with the highest value, or null if the structure is empty. */
  getMax() {
    const bucket = this.high.prev;
    return bucket === this.low ? null : bucket.head.key;
  }

  /** A key with the lowest value, or null if the structure is empty. */
  getMin() {
    const bucket = this.low.next;
    return bucket === this.high ? null : bucket.head.key;
  }

  /** The key's value; a missing key reads as 0. */
  count(key) {
    const entry = this.entries.get(key);
    return entry === undefined ? 0 : entry.bucket.count;
  }

  /** Number of distinct keys. */
  size() {
    return this.entries.size;
  }

  /** For tests: true if no bucket exists (walks nothing, just looks at the sentinels). */
  hasNoBuckets() {
    return this.low.next === this.high;
  }

  /** For tests: bucket counts strictly increase, no bucket is empty, every key sits in the right bucket. */
  checkInvariants() {
    let seen = 0;
    let previous = 0;
    let bucket = this.low.next;
    while (bucket !== this.high) {
      if (bucket.count <= previous || bucket.head === null || bucket.next.prev !== bucket) {
        return false;
      }
      let entry = bucket.head;
      while (true) {
        if (entry.bucket !== bucket || this.entries.get(entry.key) !== entry) {
          return false;
        }
        seen++;
        entry = entry.next;
        if (entry === bucket.head) {
          break;
        }
      }
      previous = bucket.count;
      bucket = bucket.next;
    }
    return seen === this.entries.size;
  }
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

function isOneOf(value, a, b) {
  return value !== null && (value === a || value === b);
}

function runTests() {
  const counter = new AllOneCounter();
  let ok = counter.getMax() === null && counter.getMin() === null && counter.size() === 0;
  check(1, ok, "an empty structure has no max or min");

  counter.plus("a");
  ok = counter.getMax() === "a" && counter.getMin() === "a" && counter.count("a") === 1;
  check(2, ok, "one key: it is both the max and the min with value 1");

  for (const key of ["a", "a", "b"]) {
    counter.plus(key); // a=3, b=1
  }
  ok = counter.getMax() === "a" && counter.getMin() === "b" && counter.count("a") === 3;
  check(3, ok, "a=3, b=1: max a, min b");

  counter.minus("a");
  counter.minus("a"); // a=1, b=1
  ok = isOneOf(counter.getMax(), "a", "b") && isOneOf(counter.getMin(), "a", "b") && counter.count("a") === 1;
  check(4, ok, "both at 1: any key may be returned, and both are");

  counter.minus("a"); // a removed
  ok = counter.getMax() === "b" && counter.getMin() === "b" && counter.count("a") === 0 && counter.size() === 1;
  check(5, ok, "minus at value 1 removes the key (reads as 0 afterwards)");

  ok = throwsError(() => counter.minus("zzz"), NoSuchElementError);
  check(6, ok, "minus on a missing key throws NoSuchElementError");

  counter.minus("b");
  ok = counter.getMax() === null && counter.size() === 0 && counter.checkInvariants() && counter.hasNoBuckets();
  check(7, ok, "removing the last key leaves no buckets behind");

  let testNumber = 7;
  const configs = [[3, 4000], [12, 6000], [200, 6000]];
  for (const [alphabetSize, steps] of configs) {
    testNumber++;
    const rng = new Random(162 + alphabetSize);
    const subject = new AllOneCounter();
    const oracle = new Map();
    let bad = null;
    for (let step = 0; step < steps; step++) {
      const key = rng.nextInt(alphabetSize);
      if ((oracle.get(key) || 0) > 0 && rng.nextDouble() < 0.45) {
        subject.minus(key);
        const remaining = oracle.get(key) - 1;
        if (remaining === 0) {
          oracle.delete(key);
        } else {
          oracle.set(key, remaining);
        }
      } else {
        subject.plus(key);
        oracle.set(key, (oracle.get(key) || 0) + 1);
      }
      let highest = null;
      let lowest = null;
      for (const value of oracle.values()) {
        highest = highest === null ? value : Math.max(highest, value);
        lowest = lowest === null ? value : Math.min(lowest, value);
      }
      const gotHigh = subject.getMax();
      const gotLow = subject.getMin();
      const mismatch = (gotHigh === null) !== (highest === null)
        || (highest !== null && (oracle.get(gotHigh) !== highest || oracle.get(gotLow) !== lowest))
        || subject.size() !== oracle.size
        || (step % 25 === 0 && !subject.checkInvariants());
      if (mismatch) {
        bad = `mismatch at step ${step}`;
        break;
      }
    }
    let same = bad === null;
    if (same) {
      for (const [key, value] of oracle) {
        same = same && subject.count(key) === value;
      }
    }
    check(testNumber, same, `${steps} seeded random plus/minus on ${alphabetSize}`
      + " keys: max and min values match a Map oracle after every step, invariants hold | "
      + (bad === null ? "" : bad));
  }

  testNumber++;
  const big = new AllOneCounter();
  const n = 100_000;
  for (let i = 0; i < n; i++) {
    big.plus(i);
  }
  for (let i = 0; i < 50; i++) {
    big.plus("hot");
  }
  for (let i = 0; i < n; i++) {
    big.minus(i);
  }
  ok = big.getMax() === "hot" && big.getMin() === "hot" && big.size() === 1 && big.count("hot") === 50
    && big.checkInvariants();
  check(testNumber, ok, "100000 keys added then removed (constant-time operations, no leftover buckets)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
