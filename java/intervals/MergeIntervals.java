/*
 * This problem was asked by Snapchat.
 *
 * Given a list of possibly overlapping intervals, return a new list of
 * intervals where all overlapping intervals have been merged.
 *
 * The input list is not necessarily ordered in any way.
 *
 * For example, given [(1, 3), (5, 8), (4, 10), (20, 25)], you should
 * return [(1, 3), (4, 10), (20, 25)].
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

public final class MergeIntervals {

    private MergeIntervals() {
    }

    /**
     * Sort by start so any intervals that overlap become adjacent in the list. Walk through once, extending the
     * current merged interval's end whenever the next interval starts at or before it; otherwise the current
     * merged interval is final and a new one begins. Each interval is a {start, end} pair; the input (and the
     * pairs in it) is not modified.
     *
     * <p>Time Complexity: O(n log n), dominated by the sort
     * <p>Space Complexity: O(n) for the output
     */
    public static long[][] mergeIntervals(long[][] intervals) {
        if (intervals.length == 0) {
            return new long[0][];
        }

        long[][] sorted = intervals.clone();
        Arrays.sort(sorted, Comparator.comparingLong((long[] interval) -> interval[0]));
        List<long[]> merged = new ArrayList<>();
        merged.add(new long[]{sorted[0][0], sorted[0][1]});

        for (int i = 1; i < sorted.length; i++) {
            long start = sorted[i][0];
            long end = sorted[i][1];
            long[] last = merged.get(merged.size() - 1);
            if (start <= last[1]) {
                last[1] = Math.max(last[1], end);
            } else {
                merged.add(new long[]{start, end});
            }
        }

        return merged.toArray(new long[0][]);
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
            {{1, 3}, {5, 8}, {4, 10}, {20, 25}},
            {},
            {{1, 5}},
            {{1, 4}, {4, 5}},                    // touching endpoints merge
            {{1, 10}, {2, 3}, {4, 5}},           // fully nested intervals
            {{5, 6}, {1, 2}},                    // unordered input, no overlap
        };
        long[][][] expecteds = {
            {{1, 3}, {4, 10}, {20, 25}},
            {},
            {{1, 5}},
            {{1, 5}},
            {{1, 10}},
            {{1, 2}, {5, 6}},
        };
        for (int i = 0; i < inputs.length; i++) {
            long[][] result = mergeIntervals(inputs[i]);
            check(i + 1, Arrays.deepEquals(result, expecteds[i]), "intervals=" + Arrays.deepToString(inputs[i])
                    + " | Expected: " + Arrays.deepToString(expecteds[i]) + ", Got: " + Arrays.deepToString(result));
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
