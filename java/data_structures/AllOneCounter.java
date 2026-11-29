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

import java.util.HashMap;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Random;

/**
 * A hash map from key to its entry, plus a doubly linked list of buckets kept in strictly increasing order of
 * count. Each bucket owns a circular doubly linked list of the keys that currently have that count. The lowest
 * bucket holds the minimum keys and the highest bucket the maximum ones, so getMin and getMax just read the end
 * buckets.
 *
 * <p>plus: the key moves from its bucket (count c) to the neighbouring bucket with count c + 1, which is created
 * right after it if it does not exist. minus: symmetric, to c - 1 (a key at 1 is deleted). Empty buckets are
 * unlinked immediately, so the list never contains one. Every step is a constant number of pointer changes: no
 * sets or maps are iterated, so the O(1) bound is genuine, not just amortised (hash map operations are expected
 * O(1)).
 *
 * <p>A missing key reads as 0; minus on a missing key throws {@link NoSuchElementException}; getMax and getMin
 * return null when the structure is empty.
 *
 * <p>Time Complexity: O(1) per operation
 * <p>Space Complexity: O(k) for k distinct keys
 */
public class AllOneCounter<K> {

    private static final class Entry<K> {
        final K key;
        Bucket<K> bucket;
        Entry<K> prev;
        Entry<K> next;

        Entry(K key) {
            this.key = key;
        }
    }

    private static final class Bucket<K> {
        final int count;
        Entry<K> head;                  // one entry of a circular list of the keys with this count
        Bucket<K> prev;
        Bucket<K> next;

        Bucket(int count) {
            this.count = count;
        }
    }

    private final Map<K, Entry<K>> entries = new HashMap<>();
    private final Bucket<K> low = new Bucket<>(0);      // sentinels; real counts start at 1
    private final Bucket<K> high = new Bucket<>(0);

    public AllOneCounter() {
        low.next = high;
        high.prev = low;
    }

    // --- linked-list plumbing ---

    private Bucket<K> insertBucketAfter(Bucket<K> bucket, int count) {
        Bucket<K> created = new Bucket<>(count);
        created.prev = bucket;
        created.next = bucket.next;
        bucket.next.prev = created;
        bucket.next = created;
        return created;
    }

    private void attach(Entry<K> entry, Bucket<K> bucket) {
        entry.bucket = bucket;
        if (bucket.head == null) {
            entry.prev = entry;
            entry.next = entry;
            bucket.head = entry;
        } else {
            Entry<K> tail = bucket.head.prev;
            entry.next = bucket.head;
            entry.prev = tail;
            tail.next = entry;
            bucket.head.prev = entry;
        }
    }

    private void detach(Entry<K> entry) {
        Bucket<K> bucket = entry.bucket;
        if (entry.next == entry) {                      // the only key: the bucket disappears
            bucket.head = null;
            bucket.prev.next = bucket.next;
            bucket.next.prev = bucket.prev;
        } else {
            entry.prev.next = entry.next;
            entry.next.prev = entry.prev;
            if (bucket.head == entry) {
                bucket.head = entry.next;
            }
        }
        entry.bucket = null;
        entry.prev = null;
        entry.next = null;
    }

    // --- public operations ---

    /** Adds the key with value 1, or increments its value by one if it already exists. */
    public void plus(K key) {
        Entry<K> entry = entries.get(key);
        if (entry == null) {
            entry = new Entry<>(key);
            entries.put(key, entry);
            Bucket<K> bucket = low.next;
            if (bucket.count != 1) {                    // also true when that is the high sentinel (count 0)
                bucket = insertBucketAfter(low, 1);
            }
            attach(entry, bucket);
            return;
        }
        Bucket<K> old = entry.bucket;
        Bucket<K> target = old.next;
        if (target.count != old.count + 1) {            // the high sentinel has count 0, so it never matches
            target = insertBucketAfter(old, old.count + 1);
        }
        detach(entry);
        attach(entry, target);
    }

    /** Decrements the value of the key, removing it if its value is currently 1. Throws if the key is absent. */
    public void minus(K key) {
        Entry<K> entry = entries.get(key);
        if (entry == null) {
            throw new NoSuchElementException(String.valueOf(key));
        }
        Bucket<K> old = entry.bucket;
        if (old.count == 1) {
            detach(entry);
            entries.remove(key);
            return;
        }
        Bucket<K> target = old.prev;
        if (target.count != old.count - 1) {            // the low sentinel has count 0, never equal to count - 1 >= 1
            target = insertBucketAfter(old.prev, old.count - 1);
        }
        detach(entry);
        attach(entry, target);
    }

    /** A key with the highest value, or null if the structure is empty. */
    public K getMax() {
        Bucket<K> bucket = high.prev;
        return bucket == low ? null : bucket.head.key;
    }

    /** A key with the lowest value, or null if the structure is empty. */
    public K getMin() {
        Bucket<K> bucket = low.next;
        return bucket == high ? null : bucket.head.key;
    }

    /** The key's value; a missing key reads as 0. */
    public int count(K key) {
        Entry<K> entry = entries.get(key);
        return entry == null ? 0 : entry.bucket.count;
    }

    /** Number of distinct keys. */
    public int size() {
        return entries.size();
    }

    /** For tests: true if no bucket exists (walks nothing, just looks at the sentinels). */
    public boolean hasNoBuckets() {
        return low.next == high;
    }

    /** For tests: bucket counts strictly increase, no bucket is empty, every key sits in the right bucket. */
    public boolean checkInvariants() {
        int seen = 0;
        int previous = 0;
        Bucket<K> bucket = low.next;
        while (bucket != high) {
            if (bucket.count <= previous || bucket.head == null || bucket.next.prev != bucket) {
                return false;
            }
            Entry<K> entry = bucket.head;
            while (true) {
                if (entry.bucket != bucket || entries.get(entry.key) != entry) {
                    return false;
                }
                seen++;
                entry = entry.next;
                if (entry == bucket.head) {
                    break;
                }
            }
            previous = bucket.count;
            bucket = bucket.next;
        }
        return seen == entries.size();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean isOneOf(String value, String a, String b) {
        return value != null && (value.equals(a) || value.equals(b));
    }

    public static void main(String[] args) {
        AllOneCounter<String> counter = new AllOneCounter<>();
        boolean ok = counter.getMax() == null && counter.getMin() == null && counter.size() == 0;
        check(1, ok, "an empty structure has no max or min");

        counter.plus("a");
        ok = "a".equals(counter.getMax()) && "a".equals(counter.getMin()) && counter.count("a") == 1;
        check(2, ok, "one key: it is both the max and the min with value 1");

        for (String key : new String[]{"a", "a", "b"}) {
            counter.plus(key);                              // a=3, b=1
        }
        ok = "a".equals(counter.getMax()) && "b".equals(counter.getMin()) && counter.count("a") == 3;
        check(3, ok, "a=3, b=1: max a, min b");

        counter.minus("a");
        counter.minus("a");                                 // a=1, b=1
        ok = isOneOf(counter.getMax(), "a", "b") && isOneOf(counter.getMin(), "a", "b") && counter.count("a") == 1;
        check(4, ok, "both at 1: any key may be returned, and both are");

        counter.minus("a");                                 // a removed
        ok = "b".equals(counter.getMax()) && "b".equals(counter.getMin()) && counter.count("a") == 0
                && counter.size() == 1;
        check(5, ok, "minus at value 1 removes the key (reads as 0 afterwards)");

        try {
            counter.minus("zzz");
            ok = false;
        } catch (NoSuchElementException e) {
            ok = true;
        }
        check(6, ok, "minus on a missing key throws NoSuchElementException");

        counter.minus("b");
        ok = counter.getMax() == null && counter.size() == 0 && counter.checkInvariants() && counter.hasNoBuckets();
        check(7, ok, "removing the last key leaves no buckets behind");

        int testNumber = 7;
        int[][] configs = {{3, 4000}, {12, 6000}, {200, 6000}};
        for (int[] config : configs) {
            int alphabetSize = config[0];
            int steps = config[1];
            testNumber++;
            Random rng = new Random(162 + alphabetSize);
            AllOneCounter<Integer> subject = new AllOneCounter<>();
            Map<Integer, Integer> oracle = new HashMap<>();
            String bad = null;
            for (int step = 0; step < steps; step++) {
                int key = rng.nextInt(alphabetSize);
                if (oracle.getOrDefault(key, 0) > 0 && rng.nextDouble() < 0.45) {
                    subject.minus(key);
                    int remaining = oracle.get(key) - 1;
                    if (remaining == 0) {
                        oracle.remove(key);
                    } else {
                        oracle.put(key, remaining);
                    }
                } else {
                    subject.plus(key);
                    oracle.merge(key, 1, Integer::sum);
                }
                Integer highest = null;
                Integer lowest = null;
                for (int value : oracle.values()) {
                    highest = highest == null ? value : Math.max(highest, value);
                    lowest = lowest == null ? value : Math.min(lowest, value);
                }
                Integer gotHigh = subject.getMax();
                Integer gotLow = subject.getMin();
                boolean mismatch = (gotHigh == null) != (highest == null)
                        || (highest != null && (!oracle.get(gotHigh).equals(highest) || !oracle.get(gotLow).equals(lowest)))
                        || subject.size() != oracle.size()
                        || (step % 25 == 0 && !subject.checkInvariants());
                if (mismatch) {
                    bad = "mismatch at step " + step;
                    break;
                }
            }
            boolean same = bad == null;
            if (same) {
                for (Map.Entry<Integer, Integer> e : oracle.entrySet()) {
                    same &= subject.count(e.getKey()) == e.getValue();
                }
            }
            check(testNumber, same, steps + " seeded random plus/minus on " + alphabetSize
                    + " keys: max and min values match a Map oracle after every step, invariants hold | "
                    + (bad == null ? "" : bad));
        }

        testNumber++;
        AllOneCounter<Object> big = new AllOneCounter<>();
        int n = 100_000;
        for (int i = 0; i < n; i++) {
            big.plus(i);
        }
        for (int i = 0; i < 50; i++) {
            big.plus("hot");
        }
        for (int i = 0; i < n; i++) {
            big.minus(i);
        }
        ok = "hot".equals(big.getMax()) && "hot".equals(big.getMin()) && big.size() == 1 && big.count("hot") == 50
                && big.checkInvariants();
        check(testNumber, ok, "100000 keys added then removed (constant-time operations, no leftover buckets)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
