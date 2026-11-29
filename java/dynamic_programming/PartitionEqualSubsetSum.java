/*
 * This problem was asked by Facebook.
 *
 * Given a multiset of integers, return whether it can be partitioned into
 * two subsets whose sums are the same.
 *
 * For example, given the multiset {15, 5, 20, 10, 35, 15, 10}, it would
 * return true, since we can split it up into {15, 5, 10, 15, 10} and
 * {20, 35}, which both add up to 55.
 *
 * Given the multiset {15, 5, 20, 10, 35}, it would return false, since we
 * can't split it up into two subsets that add up to the same sum.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class PartitionEqualSubsetSum {

    private PartitionEqualSubsetSum() {
    }

    /**
     * An odd total can never be split into two equal halves, so bail out
     * immediately. Otherwise this reduces to subset-sum: can some subset
     * of nums add up to exactly total / 2? (The complement subset then
     * automatically sums to the other half.) {@code reachable} tracks every sum
     * achievable using the elements processed so far; each number is applied to a
     * snapshot of the set, which keeps it from being counted more than once per
     * pass (0/1 knapsack style). Sums are held in longs.
     *
     * <p>Time Complexity: O(n * total_sum)
     * <p>Space Complexity: O(total_sum)
     */
    public static boolean canPartition(int[] nums) {
        long total = 0;
        for (int num : nums) {
            total += num;
        }
        if (total % 2 != 0) {
            return false;
        }

        long target = total / 2;
        Set<Long> reachable = new HashSet<>();
        reachable.add(0L);
        for (int num : nums) {
            for (long existing : new ArrayList<>(reachable)) {
                long newSum = existing + num;
                if (newSum == target) {
                    return true;
                }
                if (newSum < target) {
                    reachable.add(newSum);
                }
            }
        }

        return reachable.contains(target);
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
        int[][] inputs = {
            {15, 5, 20, 10, 35, 15, 10},
            {15, 5, 20, 10, 35},      // odd total (85) -- can't split evenly
            {1, 1},
            {1},
            {},                       // two empty subsets, both sum to 0
            {1, 5, 11, 5},            // {11} and {5, 5, 1}, both sum to 11
            {1, 2, 3, 5},             // total=11, odd -- can't split evenly
        };
        boolean[] expected = {true, false, true, false, true, true, false};

        for (int i = 0; i < inputs.length; i++) {
            boolean result = canPartition(inputs[i]);
            check(i + 1, result == expected[i], "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
