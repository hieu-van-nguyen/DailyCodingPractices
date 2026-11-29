/*
 * This question was asked by Riot Games.
 *
 * Design and implement a HitCounter class that keeps track of requests (or
 * hits). It should support the following operations:
 *
 * record(timestamp): records a hit that happened at timestamp
 * total(): returns the total number of hits recorded
 * range(lower, upper): returns the number of hits that occurred between
 * timestamps lower and upper (inclusive)
 * Follow-up: What if our system has limited memory
 */

import java.util.Arrays;

public class HitCounter {

    private long[] timestamps = new long[16];
    private int size = 0;

    /**
     * Hits are kept in a sorted array of timestamps. Timestamps normally arrive in order, so record() is an
     * amortized O(1) append; an out-of-order timestamp is placed with a binary-search insertion so the array
     * stays sorted. range(lower, upper) is then two binary searches: the number of timestamps &lt;= upper minus
     * the number &lt; lower.
     *
     * <p>Limited-memory follow-up (not implemented here): store counts per time bucket (e.g. one counter per
     * second/minute) instead of one entry per hit, and drop buckets older than the retention window. Memory
     * becomes proportional to the window length, at the cost of range() answers being exact only at bucket
     * boundaries.
     *
     * <p>Time Complexity: record O(1) amortized (O(n) if out of order), total O(1), range O(log n)
     * <p>Space Complexity: O(n)
     */
    public HitCounter() {
    }

    /** Records a hit that happened at the given timestamp. */
    public void record(long timestamp) {
        if (size == timestamps.length) {
            timestamps = Arrays.copyOf(timestamps, size + size);
        }
        if (size > 0 && timestamp < timestamps[size - 1]) {
            int at = bisectRight(timestamp);
            System.arraycopy(timestamps, at, timestamps, at + 1, size - at);
            timestamps[at] = timestamp;
        } else {
            timestamps[size] = timestamp;
        }
        size++;
    }

    /** Returns the total number of hits recorded. */
    public int total() {
        return size;
    }

    /** Returns the number of hits between lower and upper (both inclusive); 0 when lower is above upper. */
    public int range(long lower, long upper) {
        if (lower > upper) {
            return 0;
        }
        return bisectRight(upper) - bisectLeft(lower);
    }

    /** Number of timestamps strictly less than value. */
    private int bisectLeft(long value) {
        int low = 0;
        int high = size;
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (timestamps[mid] < value) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        return low;
    }

    /** Number of timestamps less than or equal to value. */
    private int bisectRight(long value) {
        int low = 0;
        int high = size;
        while (low < high) {
            int mid = low + (high - low) / 2;
            if (value < timestamps[mid]) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }
        return low;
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
        HitCounter counter = new HitCounter();
        check(1, counter.total() == 0 && counter.range(0, 100) == 0, "empty counter");

        for (long t : new long[]{1, 2, 2, 5, 9, 9, 9, 20}) {
            counter.record(t);
        }

        check(2, counter.total() == 8, "total after 8 hits | Expected: 8, Got: " + counter.total());

        long[][] cases = {
            {2, 9, 6},
            {3, 8, 1},
            {10, 19, 0},
            {0, 100, 8},
            {9, 9, 3},
            {20, 20, 1},
            {9, 2, 0},
        };
        String[] names = {
            "both ends inclusive, duplicates counted",
            "only the hit at 5",
            "empty window between hits",
            "window covering everything",
            "single-timestamp window",
            "last timestamp",
            "lower > upper",
        };
        int testNumber = 2;
        for (int i = 0; i < cases.length; i++) {
            testNumber++;
            int result = counter.range(cases[i][0], cases[i][1]);
            check(testNumber, result == cases[i][2], "range(" + cases[i][0] + ", " + cases[i][1] + ") " + names[i]
                    + " | Expected: " + cases[i][2] + ", Got: " + result);
        }

        // Out-of-order arrival must not break later range queries.
        testNumber++;
        counter.record(4);
        boolean ok = counter.total() == 9 && counter.range(3, 5) == 2 && counter.range(2, 9) == 7;
        check(testNumber, ok, "out-of-order record(4) keeps ranges correct");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
