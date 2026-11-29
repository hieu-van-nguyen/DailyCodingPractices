/*
 * This problem was asked by Google.
 *
 * Given an array of integers, return a new array where each element in the
 * new array is the number of smaller elements to the right of that element
 * in the original input array.
 *
 * For example, given the array [3, 4, 9, 6, 1], return [1, 1, 2, 1, 0],
 * since:
 *
 * - There is 1 smaller element to the right of 3
 * - There is 1 smaller element to the right of 4
 * - There are 2 smaller elements to the right of 9
 * - There is 1 smaller element to the right of 6
 * - There are no smaller elements to the right of 1
 *
 * (Same merge-sort counting idea as CountInversions.java, but attributing
 * the count to each element instead of summing it.)
 */

import java.util.Arrays;
import java.util.Random;

public final class CountSmallerToRight {

    private CountSmallerToRight() {
    }

    /**
     * Merge sort over indices, ordered by value. While merging a sorted left half with a sorted right half, every
     * right element taken before a given left element is strictly smaller than it (ties take the left element
     * first, so equal values are not counted) and sits to its right in the original array, so that left element's
     * count grows by the number of right elements already taken. The input array is not modified.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static int[] countSmaller(int[] nums) {
        int n = nums.length;
        int[] counts = new int[n];
        int[] order = new int[n];
        for (int i = 0; i < n; i++) {
            order[i] = i;
        }
        sort(nums, counts, order, 0, n);
        return counts;
    }

    private static void sort(int[] nums, int[] counts, int[] order, int lo, int hi) {
        if (hi - lo <= 1) {
            return;
        }
        int mid = (lo + hi) >>> 1;
        sort(nums, counts, order, lo, mid);
        sort(nums, counts, order, mid, hi);

        int[] left = Arrays.copyOfRange(order, lo, mid);
        int[] right = Arrays.copyOfRange(order, mid, hi);
        int i = 0;
        int j = 0;
        for (int k = lo; k < hi; k++) {
            if (j == right.length || (i < left.length && nums[left[i]] <= nums[right[j]])) {
                counts[left[i]] += j;
                order[k] = left[i];
                i++;
            } else {
                order[k] = right[j];
                j++;
            }
        }
    }

    /** Independent O(n^2) oracle used only to cross-check small inputs. */
    public static int[] countSmallerByBruteForce(int[] nums) {
        int[] result = new int[nums.length];
        for (int i = 0; i < nums.length; i++) {
            for (int j = i + 1; j < nums.length; j++) {
                if (nums[j] < nums[i]) {
                    result[i]++;
                }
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
        int[][] inputs = {
            {3, 4, 9, 6, 1},
            {},
            {5},
            {5, 4, 3, 2, 1},    // strictly decreasing
            {1, 2, 3, 4},       // strictly increasing
            {2, 2, 2},          // equal values are not "smaller"
            {2, 0, 1},
            {-1, -1},
        };
        int[][] expecteds = {
            {1, 1, 2, 1, 0}, {}, {0}, {4, 3, 2, 1, 0}, {0, 0, 0, 0}, {0, 0, 0}, {2, 0, 0}, {0, 0},
        };

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            int[] snapshot = inputs[i].clone();
            int[] result = countSmaller(inputs[i]);
            boolean ok = Arrays.equals(result, expecteds[i]) && Arrays.equals(inputs[i], snapshot);
            check(number, ok, "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + Arrays.toString(expecteds[i])
                    + ", Got: " + Arrays.toString(result));
        }

        number++;
        Random rng = new Random(2026);
        int mismatches = 0;
        for (int round = 0; round < 300; round++) {
            int[] nums = new int[rng.nextInt(13)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(11) - 5;
            }
            if (!Arrays.equals(countSmaller(nums), countSmallerByBruteForce(nums))) {
                mismatches++;
            }
        }
        check(number, mismatches == 0, "300 seeded random arrays (with duplicates) match the O(n^2) oracle | Mismatches: "
                + mismatches);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
