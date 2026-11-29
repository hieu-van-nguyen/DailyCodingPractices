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

import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

public class LruCache<K, V> {

    private final int capacity;
    private final LinkedHashMap<K, V> cache = new LinkedHashMap<>();

    /**
     * Backed by a LinkedHashMap, which maintains insertion order and supports O(1) move-to-end (remove and
     * re-insert) and O(1) removal of the front entry -- exactly what is needed to track recency without a manual
     * doubly linked list.
     *
     * <p>get(key): O(1) -- move the accessed key to the "most recent" end.
     * <p>set(key, value): O(1) -- update/insert, then evict the front (least recently used) entry if the cache is
     * over capacity.
     *
     * <p>Time Complexity: O(1) for both get and set
     * <p>Space Complexity: O(n)
     */
    public LruCache(int n) {
        this.capacity = n;
    }

    /** Returns the value for the key (marking it most recently used), or null if there is no such key. */
    public V get(K key) {
        if (!cache.containsKey(key)) {
            return null;
        }
        V value = cache.remove(key);
        cache.put(key, value);
        return value;
    }

    /** Sets key to value (marking it most recently used), evicting the least recently used entry if over capacity. */
    public void set(K key, V value) {
        if (cache.containsKey(key)) {
            cache.remove(key);
        }
        cache.put(key, value);
        if (cache.size() > capacity) {
            Iterator<Map.Entry<K, V>> oldest = cache.entrySet().iterator();
            oldest.next();
            oldest.remove();
        }
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        LruCache<Integer, String> cache = new LruCache<>(2);
        cache.set(1, "a");
        cache.set(2, "b");
        String result1 = cache.get(1);
        check(1, "a".equals(result1), "get(1) | Expected: a, Got: " + result1);

        // Test 1's get(1) above already made 2 the LRU; inserting 3 should evict 2, not 1.
        cache.set(3, "c");
        String result = cache.get(2);
        check(2, result == null, "get(2) after eviction | Expected: null, Got: " + result);

        result = cache.get(1);
        check(3, "a".equals(result), "get(1) survives | Expected: a, Got: " + result);

        result = cache.get(3);
        check(4, "c".equals(result), "get(3) | Expected: c, Got: " + result);

        // Missing key.
        result = cache.get(99);
        check(5, result == null, "get(missing) | Expected: null, Got: " + result);

        // Overwriting an existing key updates its value and refreshes recency.
        LruCache<String, Integer> cache2 = new LruCache<>(2);
        cache2.set("x", 1);
        cache2.set("y", 2);
        cache2.set("x", 100);   // 'x' now most recent
        cache2.set("z", 3);     // evicts 'y', not 'x'
        check(6, cache2.get("y") == null && Integer.valueOf(100).equals(cache2.get("x"))
                && Integer.valueOf(3).equals(cache2.get("z")), "Overwrite refreshes recency");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
