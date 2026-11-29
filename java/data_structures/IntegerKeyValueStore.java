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

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Random;

/**
 * A hash map key -> value answers get in O(1). For maxKey we also keep, for every value, a max-heap of the keys
 * that have been given that value (a PriorityQueue with a reverse-order comparator; keys are not negated, so
 * Long.MIN_VALUE is safe).
 *
 * <p>update(key, v) writes the map and, if the value changed, pushes the key onto v's heap. It does NOT remove
 * the key from its old value's heap (that would be O(n)); instead stale entries are discarded lazily: when
 * maxKey(v) looks at the top of v's heap, it pops entries whose key no longer holds value v (or that are
 * duplicates of an already seen state) until the top is genuine. Each pushed entry is popped at most once, so the
 * cost is amortised O(log n) per operation.
 *
 * <p>Keys and values are longs (a superset of the int range); get and maxKey return null for "no such value".
 *
 * <p>Time Complexity: get O(1); update and maxKey O(log n) amortised
 * <p>Space Complexity: O(number of updates) because stale entries wait to be purged
 */
public class IntegerKeyValueStore {

    private final Map<Long, Long> values = new HashMap<>();
    private final Map<Long, PriorityQueue<Long>> keysByValue = new HashMap<>();

    /** Updates the value at key to val, or sets it if it does not exist. */
    public void update(long key, long val) {
        Long current = values.get(key);
        if (current != null && current == val) {
            return;
        }
        values.put(key, val);
        keysByValue.computeIfAbsent(val, v -> new PriorityQueue<>(Collections.reverseOrder())).add(key);
    }

    /** Returns the value stored at key, or null if no such key exists (a stored 0 is a real value). */
    public Long get(long key) {
        return values.get(key);
    }

    /** Returns the largest key with value val, or null if no key holds that value. */
    public Long maxKey(long val) {
        PriorityQueue<Long> heap = keysByValue.get(val);
        if (heap == null) {
            return null;
        }
        while (!heap.isEmpty() && !Long.valueOf(val).equals(values.get(heap.peek()))) {
            heap.poll();
        }
        if (heap.isEmpty()) {
            keysByValue.remove(val);
            return null;
        }
        return heap.peek();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean is(Long actual, long expected) {
        return actual != null && actual == expected;
    }

    public static void main(String[] args) {
        IntegerKeyValueStore kv = new IntegerKeyValueStore();
        kv.update(1, 1);
        kv.update(2, 1);
        check(1, is(kv.maxKey(1), 2), "prompt example: keys 1 and 2 hold 1, so maxKey(1) is 2 | Got: " + kv.maxKey(1));

        check(2, is(kv.get(1), 1) && is(kv.get(2), 1) && kv.get(3) == null,
                "get returns the value, or null for a missing key");

        check(3, kv.maxKey(99) == null && new IntegerKeyValueStore().maxKey(0) == null,
                "maxKey of a value nobody holds is null");

        kv.update(2, 5);
        check(4, is(kv.maxKey(1), 1) && is(kv.maxKey(5), 2) && is(kv.get(2), 5),
                "updating a key moves it to its new value (maxKey(1) falls back to 1) | Got: " + kv.maxKey(1) + ", "
                        + kv.maxKey(5));

        kv.update(2, 1);
        kv.update(2, 1);
        check(5, is(kv.maxKey(1), 2) && kv.maxKey(5) == null,
                "a key moving back to a value is found again, and repeating an update changes nothing");

        kv.update(-4, 1);
        kv.update(0, 1);
        check(6, is(kv.maxKey(1), 2) && is(kv.get(-4), 1), "negative keys and zero are fine; the largest key still wins");

        kv = new IntegerKeyValueStore();
        kv.update(7, 0);
        check(7, is(kv.get(7), 0) && is(kv.maxKey(0), 7) && kv.get(8) == null,
                "a stored value of 0 is a real value, not 'missing'");

        int testNumber = 7;
        long[][] configs = {{173, 6, 3}, {174, 40, 5}, {175, 500, 20}};
        for (long[] config : configs) {
            int seed = (int) config[0];
            int keyRange = (int) config[1];
            int valueRange = (int) config[2];
            testNumber++;
            Random rng = new Random(seed);
            IntegerKeyValueStore subject = new IntegerKeyValueStore();
            Map<Long, Long> oracle = new HashMap<>();
            String bad = null;
            for (int step = 0; step < 5000; step++) {
                long key = rng.nextInt(2 * keyRange + 1) - keyRange;
                long val = rng.nextInt(valueRange + 1);
                subject.update(key, val);
                oracle.put(key, val);
                long query = rng.nextInt(valueRange + 2);
                Long expected = null;
                for (Map.Entry<Long, Long> e : oracle.entrySet()) {
                    if (e.getValue() == query && (expected == null || e.getKey() > expected)) {
                        expected = e.getKey();
                    }
                }
                Long got = subject.maxKey(query);
                if (!java.util.Objects.equals(got, expected) || !is(subject.get(key), val)
                        || subject.get(1_000_000_000L) != null) {
                    bad = "mismatch at step " + step;
                    break;
                }
            }
            check(testNumber, bad == null, "5000 seeded random updates and queries (" + (2 * keyRange + 1) + " keys, "
                    + (valueRange + 1) + " values) match a plain map scan | " + (bad == null ? "" : bad));
        }

        testNumber++;
        kv = new IntegerKeyValueStore();
        int n = 100_000;
        for (int k = 0; k < n; k++) {
            kv.update(k, 1);
        }
        for (int k = 0; k < n; k++) {
            kv.update(k, 2);
        }
        check(testNumber, kv.maxKey(1) == null && is(kv.maxKey(2), n - 1),
                n + " keys moved from value 1 to 2: stale entries are purged lazily and the answers stay right");

        // Extra Java case: extreme long keys and values (no negation trick, so Long.MIN_VALUE works).
        testNumber++;
        kv = new IntegerKeyValueStore();
        kv.update(Long.MIN_VALUE, Long.MAX_VALUE);
        kv.update(Long.MAX_VALUE, Long.MAX_VALUE);
        kv.update(0, Long.MIN_VALUE);
        boolean ok = is(kv.maxKey(Long.MAX_VALUE), Long.MAX_VALUE) && is(kv.maxKey(Long.MIN_VALUE), 0);
        kv.update(Long.MAX_VALUE, 0);
        ok &= is(kv.maxKey(Long.MAX_VALUE), Long.MIN_VALUE) && is(kv.maxKey(0), Long.MAX_VALUE);
        check(testNumber, ok, "extreme keys and values (Long.MIN_VALUE / Long.MAX_VALUE) are handled");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
