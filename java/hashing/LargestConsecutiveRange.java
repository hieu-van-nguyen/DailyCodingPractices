/*
 * This problem was asked by Airbnb.
 *
 * Given an array of integers, return the largest range, inclusive, of integers that are all included in the array.
 *
 * For example, given the array [9, 6, 1, 3, 8, 10, 12, 11], return (8, 12) since 8, 9, 10, 11, and 12 are all in the array
 *
 * (The range is returned as a long[]{low, high}; an empty array has no range and returns null.)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class LargestConsecutiveRange {

    private LargestConsecutiveRange() {
    }

    /**
     * Put the numbers in a set. A number n starts a range exactly when n - 1 is NOT in the set; from each such
     * start, walk upward while the next integer is present. Each number is visited a constant number of times
     * (once as a possible start check, and at most once inside a walk, because walks only begin at range
     * starts), so the whole thing is linear. Returns {low, high}, both inclusive. Ties between ranges of equal
     * size go to the smaller range start. An empty array returns null; duplicates are fine. The values are
     * kept as longs so that Integer.MAX_VALUE and Integer.MIN_VALUE cause no overflow.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static long[] largestRange(int[] nums) {
        Set<Long> present = new HashSet<>();
        for (int num : nums) {
            present.add((long) num);
        }
        long[] best = null;
        for (long start : present) {
            if (present.contains(start - 1)) {
                continue;
            }
            long end = start;
            while (present.contains(end + 1)) {
                end++;
            }
            if (best == null || end - start > best[1] - best[0] || (end - start == best[1] - best[0] && start < best[0])) {
                best = new long[]{start, end};
            }
        }
        return best;
    }

    /** Independent oracle: sort the distinct values and scan for the longest run of consecutive integers. */
    public static long[] largestRangeBySorting(int[] nums) {
        Set<Integer> distinct = new TreeSet<>();
        for (int num : nums) {
            distinct.add(num);
        }
        if (distinct.isEmpty()) {
            return null;
        }
        long[] values = new long[distinct.size()];
        int index = 0;
        for (int value : distinct) {
            values[index++] = value;
        }
        long best = values[0];
        long runStart = values[0];
        long bestEnd = values[0];
        for (int i = 1; i < values.length; i++) {
            long previous = values[i - 1];
            long current = values[i];
            if (current != previous + 1) {
                runStart = current;
            }
            if (current - runStart > bestEnd - best) {
                best = runStart;
                bestEnd = current;
            }
        }
        return new long[]{best, bestEnd};
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String show(long[] range) {
        return range == null ? "null" : "(" + range[0] + ", " + range[1] + ")";
    }

    public static void main(String[] args) {
        int[] prompt = {9, 6, 1, 3, 8, 10, 12, 11};
        long[] result = largestRange(prompt);
        check(1, Arrays.equals(result, new long[]{8, 12}), "prompt example | Expected: (8, 12), Got: " + show(result));

        int[][] inputs = {{}, {5}, {1, 2, 3}, {3, 2, 1}, {1, 3, 5}, {10, 10, 10}, {-3, -2, -1, 0, 1}, {100, 4, 200, 1, 3, 2},
            {1, 2, 10, 11}, {0, 1, 5, 6, 7, 20}};
        long[][] expecteds = {null, {5, 5}, {1, 3}, {1, 3}, {1, 1}, {10, 10}, {-3, 1}, {1, 4}, {1, 2}, {5, 7}};
        int number = 1;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            result = largestRange(inputs[i]);
            check(number, Arrays.equals(result, expecteds[i]) && Arrays.equals(result, largestRangeBySorting(inputs[i])),
                    Arrays.toString(inputs[i]) + " | Expected: " + show(expecteds[i]) + ", Got: " + show(result));
        }

        number++;
        Random rng = new Random(193);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            int[] nums = new int[rng.nextInt(21)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(31) - 15;
            }
            if (!Arrays.equals(largestRange(nums), largestRangeBySorting(nums))) {
                bad++;
            }
        }
        check(number, bad == 0, "2000 seeded random arrays (with duplicates and negatives) match the sorting method | Bad: " + bad);

        number++;
        int n = 300_000;
        List<Integer> shuffled = new ArrayList<>();
        for (int i = 0; i < n; i += 2) {
            shuffled.add(i);
        }
        for (int i = 1; i < n; i += 2) {
            shuffled.add(i);
        }
        Collections.shuffle(shuffled, new Random(7));
        int[] big = new int[n];
        for (int i = 0; i < n; i++) {
            big[i] = shuffled.get(i);
        }
        check(number, Arrays.equals(largestRange(big), new long[]{0, n - 1}),
                n + " shuffled numbers forming one range, in linear time");

        number++;
        check(number, Arrays.equals(largestRange(new int[]{Integer.MAX_VALUE, Integer.MAX_VALUE - 1, Integer.MIN_VALUE}),
                        new long[]{Integer.MAX_VALUE - 1L, Integer.MAX_VALUE})
                        && Arrays.equals(largestRange(new int[]{Integer.MIN_VALUE, Integer.MIN_VALUE + 1}),
                        new long[]{Integer.MIN_VALUE, Integer.MIN_VALUE + 1L}),
                "extreme int values do not overflow when probing n - 1 and n + 1");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
