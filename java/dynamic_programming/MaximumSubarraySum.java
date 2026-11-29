/*
 * This problem was asked by Amazon.
 *
 * Given an array of numbers, find the maximum sum of any contiguous
 * subarray of the array.
 *
 * For example, given the array [34, -50, 42, 14, -5, 86], the maximum sum
 * would be 137, since we would take elements 42, 14, -5, and 86.
 *
 * Given the array [-5, -1, -8, -9], the maximum sum would be 0, since we
 * would not take any elements.
 *
 * Do this in O(N) time.
 */

import java.util.Arrays;
import java.util.Random;

public final class MaximumSubarraySum {

    private MaximumSubarraySum() {
    }

    /**
     * Kadane's algorithm, with the empty subarray (sum 0) always available as a fallback per this problem's
     * variant: at each position, either extend the best running subarray ending at the previous position, or --
     * if that running sum has gone negative -- abandon it and start fresh from 0 rather than from the current
     * element, since even a single-element subarray isn't required to be taken. Sums are accumulated in a long
     * (exact for fewer than about 2^32 elements).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long maxSubarraySum(int[] nums) {
        long best = 0;
        long current = 0;
        for (int num : nums) {
            current = Math.max(0, current + num);
            best = Math.max(best, current);
        }
        return best;
    }

    /** Independent oracle: try every contiguous subarray (including the empty one). */
    static long bruteForce(int[] nums) {
        long best = 0;
        for (int i = 0; i < nums.length; i++) {
            long sum = 0;
            for (int j = i; j < nums.length; j++) {
                sum += nums[j];
                best = Math.max(best, sum);
            }
        }
        return best;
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
            {34, -50, 42, 14, -5, 86},
            {-5, -1, -8, -9},
            {},
            {5},
            {-5},
            {1, 2, 3, 4},
        };
        long[] expecteds = {137, 0, 0, 5, 0, 10};

        for (int i = 0; i < inputs.length; i++) {
            long result = maxSubarraySum(inputs[i]);
            check(i + 1, result == expecteds[i], "Input: " + Arrays.toString(inputs[i]) + " | Expected: " + expecteds[i]
                    + ", Got: " + result);
        }

        Random rng = new Random(7);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            int[] nums = new int[rng.nextInt(12)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(41) - 20;
            }
            if (maxSubarraySum(nums) != bruteForce(nums)) {
                bad++;
            }
        }
        check(7, bad == 0, "2000 seeded random arrays match the O(n^2) subarray enumeration | Mismatches: " + bad);

        int[] huge = new int[100_000];
        Arrays.fill(huge, Integer.MAX_VALUE);
        check(8, maxSubarraySum(huge) == 100_000L * Integer.MAX_VALUE,
                "sums far beyond the int range are accumulated in a long | Got: " + maxSubarraySum(huge));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
