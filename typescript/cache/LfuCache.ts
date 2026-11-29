/*
 * This problem was asked by Google.
 *
 * Implement an LFU (Least Frequently Used) cache. It should be able to be
 * initialized with a cache size n, and contain the following methods:
 *
 * set(key, value): sets key to value. If there are already n items in the
 * cache and we are adding a new item, then it should also remove the least
 * frequently used item. If there is a tie, then the least recently used
 * key should be removed.
 * get(key): gets the value at key. If no such key exists, return null.
 * Each operation should run in O(1) time.
 */

export {};

class LfuCache<K, V> {
  private readonly capacity: number;
  private readonly values: Map<K, V> = new Map<K, V>();
  private readonly freq: Map<K, number> = new Map<K, number>();
  private readonly buckets: Map<number, Set<K>> = new Map<number, Set<K>>();
  private minFreq = 0;

  /**
   * Four structures work together to keep every operation O(1):
   * - `values`: key -> value
   * - `freq`: key -> its current use count
   * - `buckets`: freq -> the keys currently at that frequency, in least-to-most-recently-used order
   *   (insertion order of the Set doubles as recency order within a bucket, giving the LRU tie-break
   *   for free)
   * - `minFreq`: the smallest frequency that currently has any keys, so eviction never has to scan for
   *   the minimum
   *
   * Bumping a key's frequency means: remove it from buckets[oldFreq] (and if that empties the bucket that
   * happened to be minFreq, advance minFreq by 1), then insert it at the end of buckets[oldFreq + 1].
   * Eviction just removes the front (oldest) entry of buckets[minFreq].
   *
   * Time Complexity: O(1) for both get and set
   * Space Complexity: O(n)
   */
  constructor(n: number) {
    this.capacity = n;
  }

  private bucket(frequency: number): Set<K> {
    let b = this.buckets.get(frequency);
    if (b === undefined) {
      b = new Set<K>();
      this.buckets.set(frequency, b);
    }
    return b;
  }

  private bump(key: K): void {
    const oldFreq = this.freq.get(key) as number;
    const old = this.bucket(oldFreq);
    old.delete(key);
    if (old.size === 0 && this.minFreq === oldFreq) {
      this.minFreq++;
    }

    const newFreq = oldFreq + 1;
    this.freq.set(key, newFreq);
    this.bucket(newFreq).add(key);
  }

  /** Returns the value for the key (counting as a use), or null if there is no such key. */
  get(key: K): V | null {
    if (!this.values.has(key)) {
      return null;
    }
    this.bump(key);
    return this.values.get(key) as V;
  }

  /**
   * Sets key to value (counting as a use). If the cache is full and the key is new, first evicts the least
   * frequently used key, breaking ties by evicting the least recently used. A capacity of zero or less stores
   * nothing.
   */
  set(key: K, value: V): void {
    if (this.capacity <= 0) {
      return;
    }

    if (this.values.has(key)) {
      this.values.set(key, value);
      this.bump(key);
      return;
    }

    if (this.values.size >= this.capacity) {
      const minBucket = this.bucket(this.minFreq);
      const oldest = minBucket.values().next();
      if (!oldest.done) {
        const evictKey = oldest.value;
        minBucket.delete(evictKey);
        this.values.delete(evictKey);
        this.freq.delete(evictKey);
      }
    }

    this.values.set(key, value);
    this.freq.set(key, 1);
    this.bucket(1).add(key);
    this.minFreq = 1;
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

function main(): void {
  const cache = new LfuCache<number, string>(2);
  cache.set(1, "a");
  cache.set(2, "b");
  const result1 = cache.get(1); // freq(1) -> 2
  check(1, result1 === "a", `get(1) | Expected: a, Got: ${result1}`);

  // 1 has freq 2, 2 has freq 1 -> 2 is LFU and should be evicted.
  cache.set(3, "c");
  const result2 = cache.get(2);
  check(2, result2 === null, `get(2) after LFU eviction | Expected: null, Got: ${result2}`);

  const result3 = cache.get(1);
  const result4 = cache.get(3);
  check(3, result3 === "a", `get(1) survives | Expected: a, Got: ${result3}`);
  check(4, result4 === "c", `get(3) survives | Expected: c, Got: ${result4}`);

  // Explicit frequency-tie test: a, b both at freq 1; get(a) bumps a to freq 2, leaving b as the sole
  // freq-1 (and thus LRU-among-ties) entry.
  const tieCache = new LfuCache<string, number>(2);
  tieCache.set("a", 1);
  tieCache.set("b", 2);
  tieCache.get("a"); // freq(a)=2, freq(b)=1
  tieCache.set("d", 4); // evicts 'b' (b is the only freq-1 entry here)
  let evictedB = tieCache.get("b") === null;
  const keptA = tieCache.get("a") === 1;
  let keptD = tieCache.get("d") === 4;
  check(5, evictedB && keptA && keptD, "Frequency-based eviction | b evicted, a and d retained");

  // Frequency-based eviction with a single min-freq bucket: a and b both land at freq 2 while bucket[1] is
  // empty, so eviction falls to whichever key is in that min-freq bucket -- this does NOT yet distinguish
  // LRU-within-a-tie from plain insertion order, since there is nothing else in bucket[2] to disambiguate
  // against.
  const tie2 = new LfuCache<string, number>(2);
  tie2.set("a", 1);
  tie2.set("b", 2);
  tie2.get("a"); // a: freq 2
  tie2.get("b"); // b: freq 2 -- bucket[2] order is [a, b]
  tie2.set("c", 3); // cap full -> evict from minFreq=2 -> a (front of bucket[2])
  const evictedA = tie2.get("a") === null;
  const keptB2 = tie2.get("b") === 2;
  const keptC = tie2.get("c") === 3;
  check(
    6,
    evictedA && keptB2 && keptC,
    "Frequency-based eviction with a single min-freq bucket | a evicted, b and c retained",
  );

  // Real LRU-within-a-tie discriminator: three keys all reach the SAME frequency (so bucket[2] holds all
  // three, in touch order a,b,x), then the first one is re-touched -- re-ordering recency away from
  // insertion order. The next eviction must follow the new recency order (b, the now-oldest-touched of the
  // tie), not original insertion order (which would have evicted a).
  const tie3 = new LfuCache<string, number>(3);
  tie3.set("a", 1);
  tie3.set("b", 2);
  tie3.set("x", 3);
  tie3.get("a");
  tie3.get("b");
  tie3.get("x"); // all three now at freq 2, bucket[2] order: a, b, x
  tie3.get("a"); // a -> freq 3; bucket[2] order is now: b, x
  tie3.set("d", 4); // cap full -> evict from minFreq=2 -> b (LRU of the tie)
  evictedB = tie3.get("b") === null;
  const keptX = tie3.get("x") === 3;
  const keptA3 = tie3.get("a") === 1;
  keptD = tie3.get("d") === 4;
  check(
    7,
    evictedB && keptX && keptA3 && keptD,
    "LRU tie-break within equal frequency | b evicted (re-touched a survives), x and d retained",
  );

  // Missing key.
  const missing = cache.get(99);
  check(8, missing === null, `get(missing) | Expected: null, Got: ${missing}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
