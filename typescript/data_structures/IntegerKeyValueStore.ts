/*
 * This problem was asked by Google.
 *
 * Implement a key value store, where keys and values are integers, with the following methods:
 *
 * update(key, vl): updates the value at key to val, or sets it if doesn't exist
 * get(key): returns the value with key, or null if no such value exists
 * maxKey(val): returns the largest key with value val, or null if no key with that value exists
 * For example, if we ran the following calls:
 *
 * kv.update(1, 1)
 * kv.update(2, 1)
 * And then called kv.maxKey(1), it should return 2, since it's the largest key with value 1
 */

export {};

/** A small binary heap ordered by a comparator (the smallest element by `compare` is on top). */
class BinaryHeap<T> {
  private readonly items: T[] = [];
  private readonly compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  peek(): T | undefined {
    return this.items[0];
  }

  add(item: T): void {
    const items = this.items;
    let i = items.length;
    items.push(item);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) {
        break;
      }
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll(): T | undefined {
    const items = this.items;
    if (items.length === 0) {
      return undefined;
    }
    const top = items[0];
    const last = items.pop() as T;
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let best = i;
        if (l < items.length && this.compare(items[l], items[best]) < 0) {
          best = l;
        }
        if (r < items.length && this.compare(items[r], items[best]) < 0) {
          best = r;
        }
        if (best === i) {
          break;
        }
        [items[i], items[best]] = [items[best], items[i]];
        i = best;
      }
    }
    return top;
  }
}

/** Reverse natural order for bigint, so the largest key is on top of the heap. */
function reverseOrder(a: bigint, b: bigint): number {
  return a < b ? 1 : a > b ? -1 : 0;
}

/**
 * A hash map key -> value answers get in O(1). For maxKey we also keep, for every value, a max-heap of the keys
 * that have been given that value (a heap with a reverse-order comparator; keys are not negated, so
 * Long.MIN_VALUE is safe).
 *
 * update(key, v) writes the map and, if the value changed, pushes the key onto v's heap. It does NOT remove
 * the key from its old value's heap (that would be O(n)); instead stale entries are discarded lazily: when
 * maxKey(v) looks at the top of v's heap, it pops entries whose key no longer holds value v (or that are
 * duplicates of an already seen state) until the top is genuine. Each pushed entry is popped at most once, so the
 * cost is amortised O(log n) per operation.
 *
 * Keys and values are 64-bit longs held as bigint (the tests use Long.MIN_VALUE / Long.MAX_VALUE); get and
 * maxKey return null for "no such value".
 *
 * Time Complexity: get O(1); update and maxKey O(log n) amortised
 * Space Complexity: O(number of updates) because stale entries wait to be purged
 */
class IntegerKeyValueStore {
  private readonly values = new Map<bigint, bigint>();
  private readonly keysByValue = new Map<bigint, BinaryHeap<bigint>>();

  /** Updates the value at key to val, or sets it if it does not exist. */
  update(key: bigint, val: bigint): void {
    const current = this.values.get(key);
    if (current !== undefined && current === val) {
      return;
    }
    this.values.set(key, val);
    let heap = this.keysByValue.get(val);
    if (heap === undefined) {
      heap = new BinaryHeap<bigint>(reverseOrder);
      this.keysByValue.set(val, heap);
    }
    heap.add(key);
  }

  /** Returns the value stored at key, or null if no such key exists (a stored 0 is a real value). */
  get(key: bigint): bigint | null {
    const value = this.values.get(key);
    return value === undefined ? null : value;
  }

  /** Returns the largest key with value val, or null if no key holds that value. */
  maxKey(val: bigint): bigint | null {
    const heap = this.keysByValue.get(val);
    if (heap === undefined) {
      return null;
    }
    while (!heap.isEmpty() && this.values.get(heap.peek() as bigint) !== val) {
      heap.poll();
    }
    if (heap.isEmpty()) {
      this.keysByValue.delete(val);
      return null;
    }
    return heap.peek() as bigint;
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

function is(actual: bigint | null, expected: bigint): boolean {
  return actual !== null && actual === expected;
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

const LONG_MIN = -(2n ** 63n);
const LONG_MAX = 2n ** 63n - 1n;

function main(): void {
  let kv = new IntegerKeyValueStore();
  kv.update(1n, 1n);
  kv.update(2n, 1n);
  check(1, is(kv.maxKey(1n), 2n), `prompt example: keys 1 and 2 hold 1, so maxKey(1) is 2 | Got: ${kv.maxKey(1n)}`);

  check(2, is(kv.get(1n), 1n) && is(kv.get(2n), 1n) && kv.get(3n) === null,
    "get returns the value, or null for a missing key");

  check(3, kv.maxKey(99n) === null && new IntegerKeyValueStore().maxKey(0n) === null,
    "maxKey of a value nobody holds is null");

  kv.update(2n, 5n);
  check(4, is(kv.maxKey(1n), 1n) && is(kv.maxKey(5n), 2n) && is(kv.get(2n), 5n),
    `updating a key moves it to its new value (maxKey(1) falls back to 1) | Got: ${kv.maxKey(1n)}, ${kv.maxKey(5n)}`);

  kv.update(2n, 1n);
  kv.update(2n, 1n);
  check(5, is(kv.maxKey(1n), 2n) && kv.maxKey(5n) === null,
    "a key moving back to a value is found again, and repeating an update changes nothing");

  kv.update(-4n, 1n);
  kv.update(0n, 1n);
  check(6, is(kv.maxKey(1n), 2n) && is(kv.get(-4n), 1n), "negative keys and zero are fine; the largest key still wins");

  kv = new IntegerKeyValueStore();
  kv.update(7n, 0n);
  check(7, is(kv.get(7n), 0n) && is(kv.maxKey(0n), 7n) && kv.get(8n) === null,
    "a stored value of 0 is a real value, not 'missing'");

  let testNumber = 7;
  const configs: number[][] = [[173, 6, 3], [174, 40, 5], [175, 500, 20]];
  for (const config of configs) {
    const seed = config[0];
    const keyRange = config[1];
    const valueRange = config[2];
    testNumber++;
    const rng = mulberry32(seed);
    const subject = new IntegerKeyValueStore();
    const oracle = new Map<bigint, bigint>();
    let bad: string | null = null;
    for (let step = 0; step < 5000; step++) {
      const key = BigInt(nextInt(rng, 2 * keyRange + 1) - keyRange);
      const val = BigInt(nextInt(rng, valueRange + 1));
      subject.update(key, val);
      oracle.set(key, val);
      const query = BigInt(nextInt(rng, valueRange + 2));
      let expected: bigint | null = null;
      for (const [k, v] of oracle) {
        if (v === query && (expected === null || k > expected)) {
          expected = k;
        }
      }
      const got = subject.maxKey(query);
      if (got !== expected || !is(subject.get(key), val) || subject.get(1_000_000_000n) !== null) {
        bad = `mismatch at step ${step}`;
        break;
      }
    }
    check(testNumber, bad === null, `5000 seeded random updates and queries (${2 * keyRange + 1} keys, ${valueRange + 1} values) match a plain map scan | ${bad === null ? "" : bad}`);
  }

  testNumber++;
  kv = new IntegerKeyValueStore();
  const n = 100_000;
  for (let k = 0; k < n; k++) {
    kv.update(BigInt(k), 1n);
  }
  for (let k = 0; k < n; k++) {
    kv.update(BigInt(k), 2n);
  }
  check(testNumber, kv.maxKey(1n) === null && is(kv.maxKey(2n), BigInt(n - 1)),
    `${n} keys moved from value 1 to 2: stale entries are purged lazily and the answers stay right`);

  // Extra Java case: extreme long keys and values (no negation trick, so Long.MIN_VALUE works).
  testNumber++;
  kv = new IntegerKeyValueStore();
  kv.update(LONG_MIN, LONG_MAX);
  kv.update(LONG_MAX, LONG_MAX);
  kv.update(0n, LONG_MIN);
  let ok = is(kv.maxKey(LONG_MAX), LONG_MAX) && is(kv.maxKey(LONG_MIN), 0n);
  kv.update(LONG_MAX, 0n);
  ok = ok && is(kv.maxKey(LONG_MAX), LONG_MIN) && is(kv.maxKey(0n), LONG_MAX);
  check(testNumber, ok, "extreme keys and values (Long.MIN_VALUE / Long.MAX_VALUE) are handled");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
