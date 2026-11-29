/*
 * This problem was asked by Stripe.
 *
 * Given an array of integers, find the first missing positive integer in
 * linear time and constant space. In other words, find the lowest positive
 * integer that does not exist in the array. The array can contain duplicates
 * and negative numbers as well.
 *
 * For example, the input [3, 4, -1, 1] should give 2. The input [1, 2, 0]
 * should give 3.
 *
 * You can modify the input array in-place.
 */

import java.util.Arrays;

public final class FirstMissingPositive {

    private FirstMissingPositive() {
    }

    /**
     * Returns the lowest positive integer that does not occur in the array. The array is rearranged in place.
     *
     * <p>Cyclic-sort / index-placement approach: place each value v (1 &lt;= v &lt;= n) at index v - 1 by
     * swapping in place, then scan for the first index whose value doesn't match index + 1. Uses no auxiliary
     * set/map, so it holds to true O(1) extra space.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1) (in-place, no extra set/map)
     */
    public static int firstMissingPositive(int[] nums) {
        int n = nums.length;

        int i = 0;
        while (i < n) {
            int v = nums[i];
            if (v >= 1 && v <= n && nums[v - 1] != v) {
                int target = v - 1;
                nums[i] = nums[target];
                nums[target] = v;
            } else {
                i++;
            }
        }

        for (i = 0; i < n; i++) {
            if (nums[i] != i + 1) {
                return i + 1;
            }
        }

        return n + 1;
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
                {3, 4, -1, 1},
                {1, 2, 0},
                {1, 2, 3},
                {},
                {-1, -2, -3},
                {1, 1, 2, 2},          // duplicates
                {2, 2, 2, 2},          // duplicates, missing 1
                {7, 8, 9, 11, 12},
        };
        int[] expected = {2, 3, 4, 1, 1, 3, 1, 1};

        for (int i = 0; i < inputs.length; i++) {
            int[] inputCopy = inputs[i].clone();
            int result = firstMissingPositive(inputCopy);
            check(i + 1, result == expected[i], "Input: " + Arrays.toString(inputs[i]) + " | Expected: " + expected[i]
                    + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
