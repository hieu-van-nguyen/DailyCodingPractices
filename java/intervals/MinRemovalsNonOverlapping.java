/*
 * This problem was asked by Stripe.
 *
 * Given a collection of intervals, find the minimum number of intervals you
 * need to remove to make the rest of the intervals non-overlapping.
 *
 * Intervals can "touch", such as [0, 1] and [1, 2], but they won't be
 * considered overlapping.
 *
 * For example, given the intervals (7, 9), (2, 4), (5, 8), return 1 as the
 * last interval can be removed and the first two won't overlap.
 *
 * The intervals are not necessarily sorted in any order.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

public final class MinRemovalsNonOverlapping {

    private MinRemovalsNonOverlapping() {
    }

    /**
     * Classic activity selection. Keeping the maximum number of mutually compatible intervals is the same as
     * removing the minimum, so sort by END time and greedily keep every interval that starts at or after the end
     * of the last one kept. Finishing earliest leaves the most room for what follows. An interval starting
     * exactly where the last one ended just touches it and is kept. Answer = total - kept.
     *
     * <p>Each interval is a {start, end} pair. The input is not modified. Duplicates count as overlapping each
     * other.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n) for the sorted copy
     */
    public static int minRemovals(long[][] intervals) {
        long[][] sorted = intervals.clone();
        Arrays.sort(sorted, Comparator.comparingLong((long[] interval) -> interval[1]));
        int kept = 0;
        long lastEnd = Long.MIN_VALUE;
        for (long[] interval : sorted) {
            if (interval[0] >= lastEnd) {
                kept++;
                lastEnd = interval[1];
            }
        }
        return intervals.length - kept;
    }

    /** Independent oracle: find the largest subset (by bitmask) with no overlapping pair. */
    public static int minRemovalsBruteForce(long[][] intervals) {
        int n = intervals.length;
        int bestKept = 0;
        for (int mask = 0; mask < (1 << n); mask++) {
            List<long[]> chosen = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                if ((mask >> i & 1) != 0) {
                    chosen.add(intervals[i]);
                }
            }
            boolean disjoint = true;
            for (int i = 0; i < chosen.size() && disjoint; i++) {
                for (int j = i + 1; j < chosen.size(); j++) {
                    long[] a = chosen.get(i);
                    long[] b = chosen.get(j);
                    if (!(a[1] <= b[0] || b[1] <= a[0])) {
                        disjoint = false;
                        break;
                    }
                }
            }
            if (disjoint) {
                bestKept = Math.max(bestKept, chosen.size());
            }
        }
        return n - bestKept;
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
        long[][][] inputs = {
            {{7, 9}, {2, 4}, {5, 8}},
            {},
            {{1, 5}},
            {{0, 1}, {1, 2}, {2, 3}},              // touching intervals are fine
            {{1, 3}, {1, 3}, {1, 3}},              // identical intervals
            {{1, 10}, {2, 3}, {4, 5}, {6, 7}},     // drop the long one, keep three
            {{1, 4}, {2, 5}, {3, 6}},
            {{1, 2}, {2, 3}, {3, 4}, {1, 3}},
            {{5, 6}, {1, 2}, {3, 4}},              // unsorted but already disjoint
        };
        int[] expecteds = {1, 0, 0, 0, 2, 1, 2, 1, 0};

        int testNumber = 0;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            int result = minRemovals(inputs[i]);
            check(testNumber, result == expecteds[i], Arrays.deepToString(inputs[i]) + " | Expected: " + expecteds[i]
                    + ", Got: " + result);
        }

        testNumber++;
        long[][] original = {{7, 9}, {2, 4}, {5, 8}};
        long[][] snapshot = {{7, 9}, {2, 4}, {5, 8}};
        minRemovals(original);
        check(testNumber, Arrays.deepEquals(original, snapshot), "input is not modified");

        testNumber++;
        Random rng = new Random(10);
        List<long[][]> bad = new ArrayList<>();
        for (int round = 0; round < 400; round++) {
            long[][] intervals = new long[rng.nextInt(9)][];
            for (int i = 0; i < intervals.length; i++) {
                long start = rng.nextInt(9);
                intervals[i] = new long[]{start, start + rng.nextInt(4) + 1};
            }
            if (minRemovals(intervals) != minRemovalsBruteForce(intervals)) {
                bad.add(intervals);
            }
        }
        check(testNumber, bad.isEmpty(), "400 seeded random sets match the subset oracle | Bad: "
                + (bad.isEmpty() ? "[]" : Arrays.deepToString(bad.get(0))));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
