/*
 * This problem was asked by Amazon.
 *
 * An sorted array of integers was rotated an unknown number of times.
 *
 * Given such an array, find the index of the element in the array in
 * faster than linear time. If the element doesn't exist in the array,
 * return null.
 *
 * For example, given the array [13, 18, 25, 2, 8, 10] and the element 8,
 * return 4 (the index of 8 in the array).
 *
 * You can assume all the integers in the array are unique.
 */

import java.util.Arrays;

public final class SearchRotatedArray {

    private SearchRotatedArray() {
    }

    /**
     * Modified binary search: at each step, at least one half of [lo, mid] / [mid, hi] is guaranteed to be
     * normally sorted (since the array is just one sorted array rotated once). Check which half is sorted via the
     * endpoints, then check whether the target falls within that sorted half's range to decide which side to
     * continue into -- same halving as plain binary search, just with an extra branch to find the sorted half
     * first.
     *
     * <p>Returns the index of the target as an {@link Integer}, or {@code null} if it is not present (including
     * for an empty array).
     *
     * <p>Time Complexity: O(log n)
     * <p>Space Complexity: O(1)
     */
    public static Integer searchRotated(int[] nums, int target) {
        int lo = 0;
        int hi = nums.length - 1;

        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) {
                return mid;
            }

            if (nums[lo] <= nums[mid]) {          // left half [lo, mid] is sorted
                if (nums[lo] <= target && target < nums[mid]) {
                    hi = mid - 1;
                } else {
                    lo = mid + 1;
                }
            } else {                              // right half [mid, hi] is sorted
                if (nums[mid] < target && target <= nums[hi]) {
                    lo = mid + 1;
                } else {
                    hi = mid - 1;
                }
            }
        }

        return null;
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
            {13, 18, 25, 2, 8, 10},
            {13, 18, 25, 2, 8, 10},
            {13, 18, 25, 2, 8, 10},
            {13, 18, 25, 2, 8, 10},     // 99: not present
            {1, 2, 3, 4, 5},            // not rotated at all
            {1},                        // single element
            {},                         // empty array
        };
        int[] targets = {8, 13, 10, 99, 4, 1, 5};
        Integer[] expecteds = {4, 0, 5, null, 3, 0, null};

        for (int i = 0; i < inputs.length; i++) {
            Integer result = searchRotated(inputs[i], targets[i]);
            boolean ok = expecteds[i] == null ? result == null : expecteds[i].equals(result);
            check(i + 1, ok, "nums=" + Arrays.toString(inputs[i]) + ", target=" + targets[i] + " | Expected: "
                    + expecteds[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
