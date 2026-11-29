/*
 * This problem was asked by WhatsApp.
 *
 * Given an array of integers out of order, determine the bounds of the
 * smallest window that must be sorted in order for the entire array to be
 * sorted.
 *
 * For example, given [3, 7, 5, 6, 9], you should return (1, 3)
 */

import java.util.Arrays;

public final class SmallestWindowToSort {

    private SmallestWindowToSort() {
    }

    /**
     * Two scans decide the window's edges.
     * <ul>
     * <li>Scanning left to right with a running maximum, any element smaller than the maximum before it is out
     * of place; the LAST such index is the window's right edge (everything after it is already at least as
     * large as everything before it).</li>
     * <li>Scanning right to left with a running minimum, any element larger than the minimum after it is out of
     * place; the LAST such index found (the leftmost) is the window's left edge.</li>
     * </ul>
     * Sorting exactly that window, and nothing smaller, sorts the whole array.
     *
     * <p>Returns {@code {start, end}} as inclusive indices, or {@code null} if the array is already sorted (no
     * window needed). The input array is not modified.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int[] smallestWindowToSort(int[] nums) {
        int n = nums.length;
        int start = -1;
        int end = -1;

        long runningMax = Long.MIN_VALUE;
        for (int i = 0; i < n; i++) {
            if (nums[i] < runningMax) {
                end = i;
            } else {
                runningMax = nums[i];
            }
        }

        long runningMin = Long.MAX_VALUE;
        for (int i = n - 1; i >= 0; i--) {
            if (nums[i] > runningMin) {
                start = i;
            } else {
                runningMin = nums[i];
            }
        }

        if (end == -1) {
            return null;
        }
        return new int[]{start, end};
    }

    /**
     * Independent oracle: the shortest slice that, once sorted, makes the whole array sorted. Returns
     * {@code {start, end}} (inclusive) or {@code null} if the array is already sorted.
     */
    public static int[] smallestWindowBruteForce(int[] nums) {
        int[] target = nums.clone();
        Arrays.sort(target);
        if (Arrays.equals(nums, target)) {
            return null;
        }
        int n = nums.length;
        for (int length = 1; length <= n; length++) {
            for (int start = 0; start + length <= n; start++) {
                int[] candidate = nums.clone();
                Arrays.sort(candidate, start, start + length);
                if (Arrays.equals(candidate, target)) {
                    return new int[]{start, start + length - 1};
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
            {3, 7, 5, 6, 9},
            {1, 2, 3, 4},
            {},
            {5},
            {4, 3, 2, 1},
            {2, 1},
            {1, 3, 2, 4},
            {1, 2, 2, 1},                // duplicates: the equal 2s still have to move
            {1, 2, 5, 3, 4, 6},
            {10, 1, 2, 3},
            {1, 2, 3, 0},
            {2, 2, 2, 2},
        };
        int[][] expecteds = {
            {1, 3}, null, null, null, {0, 3}, {0, 1}, {1, 2}, {1, 3}, {2, 4}, {0, 3}, {0, 3}, null,
        };

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            int[] snapshot = inputs[i].clone();
            int[] result = smallestWindowToSort(inputs[i]);
            boolean ok = Arrays.equals(result, expecteds[i]) && Arrays.equals(inputs[i], snapshot);
            check(number, ok, "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + Arrays.toString(expecteds[i])
                    + ", Got: " + Arrays.toString(result));
        }

        number++;
        java.util.Random rng = new java.util.Random(76);
        int bad = 0;
        for (int round = 0; round < 600; round++) {
            int[] nums = new int[rng.nextInt(10)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(7);
            }
            if (!Arrays.equals(smallestWindowToSort(nums), smallestWindowBruteForce(nums))) {
                bad++;
            }
        }
        check(number, bad == 0,
                "600 seeded random arrays (with duplicates) match the shortest-window brute force | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
