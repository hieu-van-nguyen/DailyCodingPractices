/*
 * This problem was asked by Twitter.
 *
 * You are given an array of length 24, where each element represents the
 * number of new subscribers during the corresponding hour. Implement a data
 * structure that efficiently supports the following:
 *
 * update(hour: int, value: int): Increment the element at index hour by
 * value.
 * query(start: int, end: int): Retrieve the number of subscribers that have
 * signed up between start and end (inclusive).
 *
 * You can assume that all values get cleared at the end of the day, and
 * that you will not be asked for start and end values that wrap around
 * midnight
 */

import java.util.Random;

/**
 * A Fenwick (binary indexed) tree over the 24 hours. Each tree slot holds the sum of a block of hours whose size
 * is the lowest set bit of the slot's index, so both an update and a prefix sum touch only O(log 24) slots; a
 * range query is the difference of two prefix sums. For only 24 hours a plain array would also be fast, but the
 * tree keeps both operations logarithmic if the number of buckets grows (for example minutes instead of hours).
 *
 * <p>Counts are longs; arithmetic uses Math.*Exact, so an overflow throws {@link ArithmeticException} instead of
 * silently wrapping (the Python integers are unbounded).
 *
 * <p>Time Complexity: update(hour, value): O(log n); query(start, end): O(log n)
 * <p>Space Complexity: O(n)
 */
public class HourlySubscribers {

    public static final int HOURS = 24;

    private final int size;
    private long[] tree;

    public HourlySubscribers() {
        this(HOURS);
    }

    public HourlySubscribers(int hours) {
        this.size = hours;
        this.tree = new long[hours + 1];                // 1-based; slot 0 unused
    }

    /** Adds {@code value} to the given hour (0..23). */
    public void update(int hour, long value) {
        check(hour);
        int index = hour + 1;
        while (index <= size) {
            tree[index] = Math.addExact(tree[index], value);
            index += index & -index;
        }
    }

    /** Total subscribers for hours start..end inclusive. */
    public long query(int start, int end) {
        check(start);
        check(end);
        if (start > end) {
            throw new IllegalArgumentException("start must not be after end (no wrapping past midnight)");
        }
        return Math.subtractExact(prefix(end + 1), prefix(start));
    }

    /** Resets every hour to 0 (the end-of-day reset). */
    public void clear() {
        tree = new long[size + 1];
    }

    /** Sum of the first {@code count} hours. */
    private long prefix(int count) {
        long total = 0;
        while (count > 0) {
            total = Math.addExact(total, tree[count]);
            count -= count & -count;
        }
        return total;
    }

    private void check(int hour) {
        if (hour < 0 || hour >= size) {
            throw new IllegalArgumentException("hour must be between 0 and " + (size - 1));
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
        HourlySubscribers subs = new HourlySubscribers();
        subs.update(3, 5);
        subs.update(4, 2);
        subs.update(3, 1);
        boolean ok = subs.query(3, 3) == 6 && subs.query(3, 4) == 8 && subs.query(0, 23) == 8 && subs.query(5, 10) == 0;
        check(1, ok, "updates accumulate and ranges are inclusive | Got: " + subs.query(3, 3) + ", " + subs.query(3, 4)
                + ", " + subs.query(0, 23));

        subs.update(0, 1);
        subs.update(23, 4);
        ok = subs.query(0, 0) == 1 && subs.query(23, 23) == 4 && subs.query(0, 23) == 13;
        check(2, ok, "the first and last hours work | Got: " + subs.query(0, 0) + ", " + subs.query(23, 23) + ", "
                + subs.query(0, 23));

        subs.update(3, -2);
        check(3, subs.query(3, 3) == 4, "negative updates (corrections) | Expected: 4, Got: " + subs.query(3, 3));

        subs.clear();
        check(4, subs.query(0, 23) == 0, "clear() resets the whole day");

        java.util.List<String> errors = new java.util.ArrayList<>();
        String[] names = {"hour 24", "hour -1", "query with start > end", "query past 23"};
        Runnable[] calls = {
            () -> subs.update(24, 1),
            () -> subs.update(-1, 1),
            () -> subs.query(5, 2),
            () -> subs.query(0, 24),
        };
        for (int i = 0; i < calls.length; i++) {
            try {
                calls[i].run();
                errors.add(names[i]);
            } catch (IllegalArgumentException expected) {
                // rejected, as required
            }
        }
        check(5, errors.isEmpty(), "invalid hours and ranges throw IllegalArgumentException | Not rejected: " + errors);

        Random rng = new Random(62);
        HourlySubscribers random = new HourlySubscribers();
        long[] reference = new long[24];
        java.util.List<String> bad = new java.util.ArrayList<>();
        for (int i = 0; i < 3000; i++) {
            if (rng.nextDouble() < 0.5) {
                int hour = rng.nextInt(24);
                int value = rng.nextInt(26) - 5;
                random.update(hour, value);
                reference[hour] += value;
            } else {
                int start = rng.nextInt(24);
                int end = start + rng.nextInt(24 - start);
                long expected = 0;
                for (int h = start; h <= end; h++) {
                    expected += reference[h];
                }
                if (random.query(start, end) != expected) {
                    bad.add("(" + start + ", " + end + ")");
                }
            }
        }
        check(6, bad.isEmpty(), "3000 seeded random operations match a plain array | Bad: " + bad);

        HourlySubscribers wide = new HourlySubscribers(1000);
        long expectedRange = 0;
        long expectedAll = 0;
        for (int i = 0; i < 1000; i++) {
            wide.update(i, i);
            expectedAll += i;
            if (i >= 10 && i <= 19) {
                expectedRange += i;
            }
        }
        check(7, wide.query(10, 19) == expectedRange && wide.query(0, 999) == expectedAll,
                "the same structure scales to 1000 buckets");

        // Extra Java case: values beyond the int range are fine, and a long overflow is reported, not wrapped.
        HourlySubscribers huge = new HourlySubscribers();
        huge.update(5, 4_000_000_000L);
        huge.update(5, 4_000_000_000L);
        boolean sumOk = huge.query(5, 5) == 8_000_000_000L;
        boolean overflowThrown = false;
        try {
            huge.update(5, Long.MAX_VALUE);
        } catch (ArithmeticException e) {
            overflowThrown = true;
        }
        check(8, sumOk && overflowThrown,
                "counts beyond the int range work; a long overflow throws ArithmeticException instead of wrapping");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
