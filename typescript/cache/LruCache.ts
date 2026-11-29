/*
 * This problem was asked by Google.
 *
 * Implement an LRU (Least Recently Used) cache. It should be able to be
 * initialized with a cache size n, and contain the following methods:
 *
 * set(key, value): sets key to value. If there are already n items in the
 * cache and we are adding a new item, then it should also remove the least
 * recently used item.
 * get(key): gets the value at key. If no such key exists, return null.
 * Each operation should run in O(1) time.
 */

export {};

class LruCache<K, V> {
  private readonly capacity: number;
  private readonly cache: Map<K, V> = new Map<K, V>();

  /**
   * Backed by a Map, which maintains insertion order and supports O(1) move-to-end (delete and
   * re-insert) and O(1) removal of the front entry -- exactly what is needed to track recency without a manual
   * doubly linked list.
   *
   * get(key): O(1) -- move the accessed key to the "most recent" end.
   * set(key, value): O(1) -- update/insert, then evict the front (least recently used) entry if the cache is
   * over capacity.
   *
   * Time Complexity: O(1) for both get and set
   * Space Complexity: O(n)
   */
  constructor(n: number) {
    this.capacity = n;
  }

  /** Returns the value for the key (marking it most recently used), or null if there is no such key. */
  get(key: K): V | null {
    if (!this.cache.has(key)) {
      return null;
    }
    const value = this.cache.get(key) as V;
    this.cache.delete(key);
    this.cache.set(key, value);
    return value;
  }

  /** Sets key to value (marking it most recently used), evicting the least recently used entry if over capacity. */
  set(key: K, value: V): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }
    this.cache.set(key, value);
    if (this.cache.size > this.capacity) {
      const oldest = this.cache.keys().next();
      if (!oldest.done) {
        this.cache.delete(oldest.value);
      }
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

function main(): void {
  const cache = new LruCache<number, string>(2);
  cache.set(1, "a");
  cache.set(2, "b");
  const result1 = cache.get(1);
  check(1, result1 === "a", `get(1) | Expected: a, Got: ${result1}`);

  // Test 1's get(1) above already made 2 the LRU; inserting 3 should evict 2, not 1.
  cache.set(3, "c");
  let result = cache.get(2);
  check(2, result === null, `get(2) after eviction | Expected: null, Got: ${result}`);

  result = cache.get(1);
  check(3, result === "a", `get(1) survives | Expected: a, Got: ${result}`);

  result = cache.get(3);
  check(4, result === "c", `get(3) | Expected: c, Got: ${result}`);

  // Missing key.
  result = cache.get(99);
  check(5, result === null, `get(missing) | Expected: null, Got: ${result}`);

  // Overwriting an existing key updates its value and refreshes recency.
  const cache2 = new LruCache<string, number>(2);
  cache2.set("x", 1);
  cache2.set("y", 2);
  cache2.set("x", 100); // 'x' now most recent
  cache2.set("z", 3); // evicts 'y', not 'x'
  check(6, cache2.get("y") === null && cache2.get("x") === 100 && cache2.get("z") === 3, "Overwrite refreshes recency");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
