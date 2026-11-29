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

export {};

class NoSuchElementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

class Entry<K> {
  readonly key: K;
  bucket: Bucket<K> | null = null;
  prev: Entry<K> | null = null;
  next: Entry<K> | null = null;

  constructor(key: K) {
    this.key = key;
  }
}

class Bucket<K> {
  readonly count: number;
  head: Entry<K> | null = null; // one entry of a circular list of the keys with this count
  prev: Bucket<K> | null = null;
  next: Bucket<K> | null = null;

  constructor(count: number) {
    this.count = count;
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
class AllOneCounter<K> {
  private readonly entries = new Map<K, Entry<K>>();
  private readonly low = new Bucket<K>(0); // sentinels; real counts start at 1
  private readonly high = new Bucket<K>(0);

  constructor() {
    this.low.next = this.high;
    this.high.prev = this.low;
  }

  // --- linked-list plumbing ---

  private insertBucketAfter(bucket: Bucket<K>, count: number): Bucket<K> {
    const created = new Bucket<K>(count);
    const after = bucket.next!;
    created.prev = bucket;
    created.next = after;
    after.prev = created;
    bucket.next = created;
    return created;
  }

  private attach(entry: Entry<K>, bucket: Bucket<K>): void {
    entry.bucket = bucket;
    if (bucket.head === null) {
      entry.prev = entry;
      entry.next = entry;
      bucket.head = entry;
    } else {
      const tail = bucket.head.prev!;
      entry.next = bucket.head;
      entry.prev = tail;
      tail.next = entry;
      bucket.head.prev = entry;
    }
  }

  private detach(entry: Entry<K>): void {
    const bucket = entry.bucket!;
    if (entry.next === entry) { // the only key: the bucket disappears
      bucket.head = null;
      bucket.prev!.next = bucket.next;
      bucket.next!.prev = bucket.prev;
    } else {
      entry.prev!.next = entry.next;
      entry.next!.prev = entry.prev;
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
  plus(key: K): void {
    let entry = this.entries.get(key);
    if (entry === undefined) {
      entry = new Entry<K>(key);
      this.entries.set(key, entry);
      let bucket = this.low.next!;
      if (bucket.count !== 1) { // also true when that is the high sentinel (count 0)
        bucket = this.insertBucketAfter(this.low, 1);
      }
      this.attach(entry, bucket);
      return;
    }
    const old = entry.bucket!;
    let target = old.next!;
    if (target.count !== old.count + 1) { // the high sentinel has count 0, so it never matches
      target = this.insertBucketAfter(old, old.count + 1);
    }
    this.detach(entry);
    this.attach(entry, target);
  }

  /** Decrements the value of the key, removing it if its value is currently 1. Throws if the key is absent. */
  minus(key: K): void {
    const entry = this.entries.get(key);
    if (entry === undefined) {
      throw new NoSuchElementError(String(key));
    }
    const old = entry.bucket!;
    if (old.count === 1) {
      this.detach(entry);
      this.entries.delete(key);
      return;
    }
    let target = old.prev!;
    if (target.count !== old.count - 1) { // the low sentinel has count 0, never equal to count - 1 >= 1
      target = this.insertBucketAfter(old.prev!, old.count - 1);
    }
    this.detach(entry);
    this.attach(entry, target);
  }

  /** A key with the highest value, or null if the structure is empty. */
  getMax(): K | null {
    const bucket = this.high.prev!;
    return bucket === this.low ? null : bucket.head!.key;
  }

  /** A key with the lowest value, or null if the structure is empty. */
  getMin(): K | null {
    const bucket = this.low.next!;
    return bucket === this.high ? null : bucket.head!.key;
  }

  /** The key's value; a missing key reads as 0. */
  count(key: K): number {
    const entry = this.entries.get(key);
    return entry === undefined ? 0 : entry.bucket!.count;
  }

  /** Number of distinct keys. */
  size(): number {
    return this.entries.size;
  }

  /** For tests: true if no bucket exists (walks nothing, just looks at the sentinels). */
  hasNoBuckets(): boolean {
    return this.low.next === this.high;
  }

  /** For tests: bucket counts strictly increase, no bucket is empty, every key sits in the right bucket. */
  checkInvariants(): boolean {
    let seen = 0;
    let previous = 0;
    let bucket = this.low.next!;
    while (bucket !== this.high) {
      if (bucket.count <= previous || bucket.head === null || bucket.next!.prev !== bucket) {
        return false;
      }
      let entry: Entry<K> = bucket.head;
      while (true) {
        if (entry.bucket !== bucket || this.entries.get(entry.key) !== entry) {
          return false;
        }
        seen++;
        entry = entry.next!;
        if (entry === bucket.head) {
          break;
        }
      }
      previous = bucket.count;
      bucket = bucket.next!;
    }
    return seen === this.entries.size;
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

function isOneOf(value: string | null, a: string, b: string): boolean {
  return value !== null && (value === a || value === b);
}

/** mulberry32 seeded PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function main(): void {
  const counter = new AllOneCounter<string>();
  let ok = counter.getMax() === null && counter.getMin() === null && counter.size() === 0;
  check(1, ok, "an empty structure has no max or min");

  counter.plus("a");
  ok = "a" === counter.getMax() && "a" === counter.getMin() && counter.count("a") === 1;
  check(2, ok, "one key: it is both the max and the min with value 1");

  for (const key of ["a", "a", "b"]) {
    counter.plus(key); // a=3, b=1
  }
  ok = "a" === counter.getMax() && "b" === counter.getMin() && counter.count("a") === 3;
  check(3, ok, "a=3, b=1: max a, min b");

  counter.minus("a");
  counter.minus("a"); // a=1, b=1
  ok = isOneOf(counter.getMax(), "a", "b") && isOneOf(counter.getMin(), "a", "b") && counter.count("a") === 1;
  check(4, ok, "both at 1: any key may be returned, and both are");

  counter.minus("a"); // a removed
  ok = "b" === counter.getMax() && "b" === counter.getMin() && counter.count("a") === 0
    && counter.size() === 1;
  check(5, ok, "minus at value 1 removes the key (reads as 0 afterwards)");

  try {
    counter.minus("zzz");
    ok = false;
  } catch (e: unknown) {
    ok = e instanceof NoSuchElementError;
  }
  check(6, ok, "minus on a missing key throws NoSuchElementException");

  counter.minus("b");
  ok = counter.getMax() === null && counter.size() === 0 && counter.checkInvariants() && counter.hasNoBuckets();
  check(7, ok, "removing the last key leaves no buckets behind");

  let testNumber = 7;
  const configs: number[][] = [[3, 4000], [12, 6000], [200, 6000]];
  for (const config of configs) {
    const alphabetSize = config[0];
    const steps = config[1];
    testNumber++;
    const rand = mulberry32(162 + alphabetSize);
    const nextInt = (n: number): number => Math.floor(rand() * n);
    const subject = new AllOneCounter<number>();
    const oracle = new Map<number, number>();
    let bad: string | null = null;
    for (let step = 0; step < steps; step++) {
      const key = nextInt(alphabetSize);
      if ((oracle.get(key) ?? 0) > 0 && rand() < 0.45) {
        subject.minus(key);
        const remaining = oracle.get(key)! - 1;
        if (remaining === 0) {
          oracle.delete(key);
        } else {
          oracle.set(key, remaining);
        }
      } else {
        subject.plus(key);
        oracle.set(key, (oracle.get(key) ?? 0) + 1);
      }
      let highest: number | null = null;
      let lowest: number | null = null;
      for (const value of oracle.values()) {
        highest = highest === null ? value : Math.max(highest, value);
        lowest = lowest === null ? value : Math.min(lowest, value);
      }
      const gotHigh = subject.getMax();
      const gotLow = subject.getMin();
      const mismatch = (gotHigh === null) !== (highest === null)
        || (highest !== null && (oracle.get(gotHigh!) !== highest || oracle.get(gotLow!) !== lowest))
        || subject.size() !== oracle.size
        || (step % 25 === 0 && !subject.checkInvariants());
      if (mismatch) {
        bad = `mismatch at step ${step}`;
        break;
      }
    }
    let same = bad === null;
    if (same) {
      for (const [k, v] of oracle) {
        same = same && subject.count(k) === v;
      }
    }
    check(testNumber, same, `${steps} seeded random plus/minus on ${alphabetSize}`
      + " keys: max and min values match a Map oracle after every step, invariants hold | "
      + (bad === null ? "" : bad));
  }

  testNumber++;
  const big = new AllOneCounter<number | string>();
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
  ok = "hot" === big.getMax() && "hot" === big.getMin() && big.size() === 1 && big.count("hot") === 50
    && big.checkInvariants();
  check(testNumber, ok, "100000 keys added then removed (constant-time operations, no leftover buckets)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
