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

import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.Map;

public class LfuCache<K, V> {

    private final int capacity;
    private final Map<K, V> values = new HashMap<>();
    private final Map<K, Integer> freq = new HashMap<>();
    private final Map<Integer, LinkedHashSet<K>> buckets = new HashMap<>();
    private int minFreq = 0;

    /**
     * Four structures work together to keep every operation O(1):
     * <ul>
     * <li>{@code values}: key -&gt; value</li>
     * <li>{@code freq}: key -&gt; its current use count</li>
     * <li>{@code buckets}: freq -&gt; the keys currently at that frequency, in least-to-most-recently-used order
     * (insertion order of the LinkedHashSet doubles as recency order within a bucket, giving the LRU tie-break
     * for free)</li>
     * <li>{@code minFreq}: the smallest frequency that currently has any keys, so eviction never has to scan for
     * the minimum</li>
     * </ul>
     * Bumping a key's frequency means: remove it from buckets[oldFreq] (and if that empties the bucket that
     * happened to be minFreq, advance minFreq by 1), then insert it at the end of buckets[oldFreq + 1].
     * Eviction just removes the front (oldest) entry of buckets[minFreq].
     *
     * <p>Time Complexity: O(1) for both get and set
     * <p>Space Complexity: O(n)
     */
    public LfuCache(int n) {
        this.capacity = n;
    }

    private LinkedHashSet<K> bucket(int frequency) {
        return buckets.computeIfAbsent(frequency, f -> new LinkedHashSet<>());
    }

    private void bump(K key) {
        int oldFreq = freq.get(key);
        LinkedHashSet<K> old = bucket(oldFreq);
        old.remove(key);
        if (old.isEmpty() && minFreq == oldFreq) {
            minFreq++;
        }

        int newFreq = oldFreq + 1;
        freq.put(key, newFreq);
        bucket(newFreq).add(key);
    }

    /** Returns the value for the key (counting as a use), or null if there is no such key. */
    public V get(K key) {
        if (!values.containsKey(key)) {
            return null;
        }
        bump(key);
        return values.get(key);
    }

    /**
     * Sets key to value (counting as a use). If the cache is full and the key is new, first evicts the least
     * frequently used key, breaking ties by evicting the least recently used. A capacity of zero or less stores
     * nothing.
     */
    public void set(K key, V value) {
        if (capacity <= 0) {
            return;
        }

        if (values.containsKey(key)) {
            values.put(key, value);
            bump(key);
            return;
        }

        if (values.size() >= capacity) {
            Iterator<K> oldest = bucket(minFreq).iterator();
            K evictKey = oldest.next();
            oldest.remove();
            values.remove(evictKey);
            freq.remove(evictKey);
        }

        values.put(key, value);
        freq.put(key, 1);
        bucket(1).add(key);
        minFreq = 1;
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
        LfuCache<Integer, String> cache = new LfuCache<>(2);
        cache.set(1, "a");
        cache.set(2, "b");
        String result1 = cache.get(1);   // freq(1) -> 2
        check(1, "a".equals(result1), "get(1) | Expected: a, Got: " + result1);

        // 1 has freq 2, 2 has freq 1 -> 2 is LFU and should be evicted.
        cache.set(3, "c");
        String result2 = cache.get(2);
        check(2, result2 == null, "get(2) after LFU eviction | Expected: null, Got: " + result2);

        String result3 = cache.get(1);
        String result4 = cache.get(3);
        check(3, "a".equals(result3), "get(1) survives | Expected: a, Got: " + result3);
        check(4, "c".equals(result4), "get(3) survives | Expected: c, Got: " + result4);

        // Explicit frequency-tie test: a, b both at freq 1; get(a) bumps a to freq 2, leaving b as the sole
        // freq-1 (and thus LRU-among-ties) entry.
        LfuCache<String, Integer> tieCache = new LfuCache<>(2);
        tieCache.set("a", 1);
        tieCache.set("b", 2);
        tieCache.get("a");          // freq(a)=2, freq(b)=1
        tieCache.set("d", 4);       // evicts 'b' (b is the only freq-1 entry here)
        boolean evictedB = tieCache.get("b") == null;
        boolean keptA = Integer.valueOf(1).equals(tieCache.get("a"));
        boolean keptD = Integer.valueOf(4).equals(tieCache.get("d"));
        check(5, evictedB && keptA && keptD, "Frequency-based eviction | b evicted, a and d retained");

        // Frequency-based eviction with a single min-freq bucket: a and b both land at freq 2 while bucket[1] is
        // empty, so eviction falls to whichever key is in that min-freq bucket -- this does NOT yet distinguish
        // LRU-within-a-tie from plain insertion order, since there is nothing else in bucket[2] to disambiguate
        // against.
        LfuCache<String, Integer> tie2 = new LfuCache<>(2);
        tie2.set("a", 1);
        tie2.set("b", 2);
        tie2.get("a");       // a: freq 2
        tie2.get("b");       // b: freq 2 -- bucket[2] order is [a, b]
        tie2.set("c", 3);    // cap full -> evict from minFreq=2 -> a (front of bucket[2])
        boolean evictedA = tie2.get("a") == null;
        boolean keptB2 = Integer.valueOf(2).equals(tie2.get("b"));
        boolean keptC = Integer.valueOf(3).equals(tie2.get("c"));
        check(6, evictedA && keptB2 && keptC,
                "Frequency-based eviction with a single min-freq bucket | a evicted, b and c retained");

        // Real LRU-within-a-tie discriminator: three keys all reach the SAME frequency (so bucket[2] holds all
        // three, in touch order a,b,x), then the first one is re-touched -- re-ordering recency away from
        // insertion order. The next eviction must follow the new recency order (b, the now-oldest-touched of the
        // tie), not original insertion order (which would have evicted a).
        LfuCache<String, Integer> tie3 = new LfuCache<>(3);
        tie3.set("a", 1);
        tie3.set("b", 2);
        tie3.set("x", 3);
        tie3.get("a");
        tie3.get("b");
        tie3.get("x");       // all three now at freq 2, bucket[2] order: a, b, x
        tie3.get("a");       // a -> freq 3; bucket[2] order is now: b, x
        tie3.set("d", 4);    // cap full -> evict from minFreq=2 -> b (LRU of the tie)
        evictedB = tie3.get("b") == null;
        boolean keptX = Integer.valueOf(3).equals(tie3.get("x"));
        boolean keptA3 = Integer.valueOf(1).equals(tie3.get("a"));
        keptD = Integer.valueOf(4).equals(tie3.get("d"));
        check(7, evictedB && keptX && keptA3 && keptD,
                "LRU tie-break within equal frequency | b evicted (re-touched a survives), x and d retained");

        // Missing key.
        String missing = cache.get(99);
        check(8, missing == null, "get(missing) | Expected: null, Got: " + missing);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
