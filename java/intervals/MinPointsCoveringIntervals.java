/*
 * This problem was asked by Google.
 *
 * Given a set of closed intervals, find the smallest set of numbers that
 * covers all the intervals. If there are multiple smallest sets, return
 * any of them.
 *
 * For example, given the intervals [0, 3], [2, 6], [3, 4], [6, 9], one set
 * of numbers that covers all these intervals is {3, 6}
 *
 * This problem was asked by Microsoft.
 *
 * Let X be a set of n intervals on the real line. We say that a set of
 * points P "stabs" X if every interval in X contains at least one point in
 * P. Compute the smallest set of points that stabs X.
 *
 * For example, given the intervals [(1, 4), (4, 5), (7, 9), (9, 12)], you
 * should return [4, 9]
 *
 * (Same problem as above, so the same function solves it. Here the answer
 * is unique: (1, 4) and (4, 5) share only the point 4, and (7, 9) and
 * (9, 12) share only the point 9.)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Random;

public final class MinPointsCoveringIntervals {

    private MinPointsCoveringIntervals() {
    }

    /**
     * Greedy by right endpoint. Sort intervals by end; walk through them, and whenever an interval isn't already
     * covered by the last chosen point, choose that interval's <em>end</em>. The end is the furthest-right point
     * that still covers the current interval, so it covers as many of the following intervals as any choice
     * could. Intervals are closed, so an interval starting exactly at the last chosen point is covered.
     *
     * <p>Each interval is a {start, end} pair. Returns a sorted array of points. The input is not modified. Any
     * smallest set is acceptable, and this one may differ from the prompt's {3, 6} while having the same size.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static long[] minCoverPoints(long[][] intervals) {
        long[][] sorted = intervals.clone();
        Arrays.sort(sorted, Comparator.comparingLong((long[] interval) -> interval[1]));
        List<Long> points = new ArrayList<>();
        for (long[] interval : sorted) {
            if (points.isEmpty() || interval[0] > points.get(points.size() - 1)) {
                points.add(interval[1]);
            }
        }
        long[] result = new long[points.size()];
        for (int i = 0; i < result.length; i++) {
            result[i] = points.get(i);
        }
        return result;
    }

    /** Independent validity check: does every interval contain some point? */
    public static boolean covers(long[] points, long[][] intervals) {
        for (long[] interval : intervals) {
            boolean hit = false;
            for (long p : points) {
                if (interval[0] <= p && p <= interval[1]) {
                    hit = true;
                    break;
                }
            }
            if (!hit) {
                return false;
            }
        }
        return true;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static long[][] deepCopy(long[][] intervals) {
        long[][] copy = new long[intervals.length][];
        for (int i = 0; i < intervals.length; i++) {
            copy[i] = intervals[i].clone();
        }
        return copy;
    }

    public static void main(String[] args) {
        String[] names = {"prompt example", "disjoint intervals need one point each", "nested intervals",
            "single interval", "empty input", "all share a common point", "closed intervals touching at an endpoint"};
        long[][][] inputs = {
            {{0, 3}, {2, 6}, {3, 4}, {6, 9}},
            {{1, 2}, {3, 4}, {5, 6}},
            {{1, 10}, {2, 3}, {4, 5}},
            {{4, 8}},
            {},
            {{1, 5}, {2, 6}, {3, 7}},
            {{1, 2}, {2, 3}},
        };
        int[] expectedSizes = {2, 3, 2, 1, 0, 1, 1};
        for (int i = 0; i < names.length; i++) {
            long[][] snapshot = deepCopy(inputs[i]);
            long[] points = minCoverPoints(inputs[i]);
            boolean ok = points.length == expectedSizes[i] && covers(points, inputs[i])
                    && Arrays.deepEquals(inputs[i], snapshot);
            check(i + 1, ok, names[i] + " | Expected size: " + expectedSizes[i] + ", Got: " + Arrays.toString(points));
        }

        long[][] stabbing = {{1, 4}, {4, 5}, {7, 9}, {9, 12}};
        long[] points = minCoverPoints(stabbing);
        check(names.length + 1, Arrays.equals(points, new long[]{4, 9}) && covers(points, stabbing),
                "stabbing prompt example | Expected: [4, 9], Got: " + Arrays.toString(points));

        // Exhaustive oracle: try every subset of the candidate points 0..12 and keep the smallest that covers.
        Random rng = new Random(30);
        List<long[][]> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            long[][] intervals = new long[rng.nextInt(7)][];
            for (int i = 0; i < intervals.length; i++) {
                long start = rng.nextInt(9);
                intervals[i] = new long[]{start, start + rng.nextInt(5)};
            }
            int smallest = Integer.MAX_VALUE;
            for (int mask = 0; mask < (1 << 13); mask++) {
                int size = Integer.bitCount(mask);
                if (size >= smallest) {
                    continue;
                }
                long[] combo = new long[size];
                int k = 0;
                for (int p = 0; p < 13; p++) {
                    if ((mask >> p & 1) != 0) {
                        combo[k++] = p;
                    }
                }
                if (covers(combo, intervals)) {
                    smallest = size;
                }
            }
            if (minCoverPoints(intervals).length != smallest) {
                bad.add(intervals);
            }
        }
        check(names.length + 2, bad.isEmpty(), "300 seeded random sets: size equals the exhaustive minimum | Bad: "
                + (bad.isEmpty() ? "[]" : Arrays.deepToString(bad.get(0))));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
