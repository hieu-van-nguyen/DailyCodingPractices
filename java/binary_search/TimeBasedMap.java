/*
 * This problem was asked by Stripe.
 *
 * Write a map implementation with a get function that lets you retrieve
 * the value of a key at a particular time.
 *
 * It should contain the following methods:
 *
 * set(key, value, time): sets key to value for t = time.
 * get(key, time): gets the key at t = time.
 * The map should work like this. If we set a key at a particular time, it
 * will maintain that value forever or until it gets set at a later time.
 * In other words, when we get a key at a time, it should return the value
 * that was set for that key set at the most recent time.
 *
 * Consider the following examples:
 *
 * d.set(1, 1, 0) # set key 1 to value 1 at time 0
 * d.set(1, 2, 2) # set key 1 to value 2 at time 2
 * d.get(1, 1) # get key 1 at time 1 should be 1
 * d.get(1, 3) # get key 1 at time 3 should be 2
 * d.set(1, 1, 5) # set key 1 to value 1 at time 5
 * d.get(1, 0) # get key 1 at time 0 should be null
 * d.get(1, 10) # get key 1 at time 10 should be 1
 * d.set(1, 1, 0) # set key 1 to value 1 at time 0
 * d.set(1, 2, 0) # set key 1 to value 2 at time 0
 * d.get(1, 0) # get key 1 at time 0 should be 2
 *
 * Erratum: under the rule stated above ("the value set at the most recent
 * time <= the query time"), the prompt's own 6th line is inconsistent with
 * the rest of its trace -- `d.get(1, 0)` after `d.set(1, 1, 0)` should
 * return 1 (a value *was* set for time 0), not null, by the very rule the
 * prompt just defined. Every other line in the prompt's trace (including
 * the last three, which require last-write-wins between two sets made at
 * the *same* timestamp) is consistent with the standard rule, so that's
 * what's implemented and tested here; the one contradictory line is
 * treated as a prompt typo rather than a spec to satisfy.
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class TimeBasedMap<K, V> {

    /** The two parallel lists kept for one key. */
    private static final class History<V> {
        final List<Long> times = new ArrayList<>();
        final List<V> values = new ArrayList<>();
    }

    private final Map<K, History<V>> histories = new HashMap<>();

    /**
     * Each key maps to two parallel lists: {@code times} (non-decreasing, since set() calls are appended in time
     * order) and {@code values}. get() binary searches {@code times} for the rightmost entry <= the query time --
     * an upper-bound search (not a lower-bound one) is what makes two set() calls at the <em>same</em> timestamp
     * resolve to the later (last-written) one, since the later append sits to the right of the earlier one in
     * equal-time runs.
     *
     * <p>Time Complexity: O(log k) per get (k = number of set() calls for that key), O(1) amortized per set
     * <p>Space Complexity: O(k) per key
     */
    public TimeBasedMap() {
    }

    /** Sets key to value for t = time. */
    public void set(K key, V value, long time) {
        History<V> history = histories.computeIfAbsent(key, ignored -> new History<>());
        history.times.add(time);
        history.values.add(value);
    }

    /**
     * Returns the value set for the key at the most recent time <= the given time (the last write wins among
     * equal times), or {@code null} if the key is unknown or the time precedes its earliest set().
     */
    public V get(K key, long time) {
        History<V> history = histories.get(key);
        if (history == null) {
            return null;
        }

        // Upper bound: first index whose time is > the query time.
        int lo = 0;
        int hi = history.times.size();
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (history.times.get(mid) <= time) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        int index = lo - 1;
        if (index < 0) {
            return null;
        }

        return history.values.get(index);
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
        TimeBasedMap<Integer, Integer> d = new TimeBasedMap<>();
        d.set(1, 1, 0);
        d.set(1, 2, 2);

        Integer result1 = d.get(1, 1);
        check(1, Integer.valueOf(1).equals(result1), "get(1, 1) | Expected: 1, Got: " + result1);

        Integer result2 = d.get(1, 3);
        check(2, Integer.valueOf(2).equals(result2), "get(1, 3) | Expected: 2, Got: " + result2);

        d.set(1, 1, 5);
        Integer result3 = d.get(1, 10);
        check(3, Integer.valueOf(1).equals(result3), "get(1, 10) | Expected: 1, Got: " + result3);

        // Querying before the earliest set() for a key returns null.
        TimeBasedMap<Integer, Integer> d2 = new TimeBasedMap<>();
        d2.set(1, 100, 5);
        Integer result4 = d2.get(1, 2);
        check(4, result4 == null, "get before earliest set | Expected: null, Got: " + result4);

        // Last-write-wins at an identical timestamp: this is the discriminating case -- an upper-bound search
        // gives 2 (the later set), while a lower-bound search would incorrectly give 1 (the earlier set).
        TimeBasedMap<Integer, Integer> d3 = new TimeBasedMap<>();
        d3.set(1, 1, 0);
        d3.set(1, 2, 0);
        Integer result5 = d3.get(1, 0);
        check(5, Integer.valueOf(2).equals(result5), "Last-write-wins at same timestamp | Expected: 2, Got: " + result5);

        // Unknown key.
        Integer result6 = d.get(999, 0);
        check(6, result6 == null, "get(unknown key) | Expected: null, Got: " + result6);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
