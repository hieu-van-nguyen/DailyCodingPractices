/*
 * This problem was asked by Google.
 *
 * Given a sorted list of integers, square the elements and give the output
 * in sorted order.
 *
 * For example, given [-9, -2, 0, 2, 3], return [0, 4, 4, 9, 81].
 */

import java.util.Arrays;

public final class SortedSquares {

    private SortedSquares() {
    }

    /**
     * The largest square is always at one of the two ends of the sorted input (the most negative or the most
     * positive value). Keep one pointer at each end, repeatedly take the end with the larger absolute value, and
     * write its square into the output from the back toward the front. The input is not modified. Squares are
     * returned as longs, so no int value overflows.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) for the output
     */
    public static long[] sortedSquares(int[] nums) {
        long[] result = new long[nums.length];
        int lo = 0;
        int hi = nums.length - 1;

        for (int write = nums.length - 1; write >= 0; write--) {
            if (Math.abs((long) nums[lo]) > Math.abs((long) nums[hi])) {
                result[write] = (long) nums[lo] * nums[lo];
                lo++;
            } else {
                result[write] = (long) nums[hi] * nums[hi];
                hi--;
            }
        }

        return result;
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
        int[][] inputs = {{-9, -2, 0, 2, 3}, {}, {-5}, {-3, -2, -1}, {1, 2, 3}, {-2, -2, 2, 2}, {-7, -3, 2, 3, 11}};
        long[][] expecteds = {{0, 4, 4, 9, 81}, {}, {25}, {1, 4, 9}, {1, 4, 9}, {4, 4, 4, 4}, {4, 9, 9, 49, 121}};

        int testNumber = 0;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            long[] result = sortedSquares(inputs[i]);
            check(testNumber, Arrays.equals(result, expecteds[i]), "nums=" + Arrays.toString(inputs[i]) + " | Expected: "
                    + Arrays.toString(expecteds[i]) + ", Got: " + Arrays.toString(result));
        }

        testNumber++;
        int[] original = {-4, -1, 0, 3};
        int[] snapshot = original.clone();
        sortedSquares(original);
        check(testNumber, Arrays.equals(original, snapshot), "input is not modified | Expected: "
                + Arrays.toString(snapshot) + ", Got: " + Arrays.toString(original));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
