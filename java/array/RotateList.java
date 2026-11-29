/*
 * This problem was asked by Facebook.
 *
 * Write a function that rotates a list by k elements. For example,
 * [1, 2, 3, 4, 5, 6] rotated by two becomes [3, 4, 5, 6, 1, 2].
 *
 * Try solving this without creating a copy of the list. How many swap or
 * move operations do you need?
 */

import java.util.Arrays;

public final class RotateList {

    private RotateList() {
    }

    /**
     * Three-reversal rotation, entirely in place. To rotate left by k: reverse the first k elements, reverse
     * the remaining n - k, then reverse the whole array. Each reversal is done with pairwise swaps.
     *
     * <p>Answer to "how many swaps": floor(k/2) + floor((n-k)/2) + floor(n/2), which never exceeds n. (The
     * juggling/cycle-leader method needs exactly n element moves, the theoretical minimum since every element
     * must move, but is trickier to get right.)
     *
     * <p>k is reduced modulo n (floor modulo), so k &gt; n wraps around and a negative k rotates right.
     * Returns the number of swaps performed.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int rotateLeftCountSwaps(int[] nums, int k) {
        int n = nums.length;
        if (n == 0) {
            return 0;
        }
        int shift = Math.floorMod(k, n);
        if (shift == 0) {
            return 0;
        }

        int swaps = 0;
        int[][] ranges = {{0, shift - 1}, {shift, n - 1}, {0, n - 1}};
        for (int[] range : ranges) {
            int lo = range[0];
            int hi = range[1];
            while (lo < hi) {
                int tmp = nums[lo];
                nums[lo] = nums[hi];
                nums[hi] = tmp;
                lo++;
                hi--;
                swaps++;
            }
        }
        return swaps;
    }

    /** Rotates {@code nums} left by k in place and returns the same array object. */
    public static int[] rotateLeft(int[] nums, int k) {
        rotateLeftCountSwaps(nums, k);
        return nums;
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
            {1, 2, 3, 4, 5, 6},
            {1, 2, 3, 4, 5, 6},
            {1, 2, 3, 4, 5, 6},      // full turn
            {1, 2, 3, 4, 5, 6},      // k > n wraps
            {},
            {7},
            {1, 2, 3},               // negative k rotates right
        };
        int[] ks = {2, 0, 6, 8, 3, 5, -1};
        int[][] expecteds = {
            {3, 4, 5, 6, 1, 2},
            {1, 2, 3, 4, 5, 6},
            {1, 2, 3, 4, 5, 6},
            {3, 4, 5, 6, 1, 2},
            {},
            {7},
            {3, 1, 2},
        };

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            int[] nums = inputs[i];
            int[] result = rotateLeft(nums, ks[i]);
            boolean ok = Arrays.equals(result, expecteds[i]) && result == nums;
            check(number, ok, "rotate_left(k=" + ks[i] + ") | Expected: " + Arrays.toString(expecteds[i]) + ", Got: "
                    + Arrays.toString(result) + ", same array object: " + (result == nums));
        }

        // Swap counts: n=6,k=2 -> 1 + 2 + 3 = 6;  n=7,k=3 -> 1 + 2 + 3 = 6.
        int[][] swapInputs = {{1, 2, 3, 4, 5, 6}, {1, 2, 3, 4, 5, 6, 7}};
        int[] swapKs = {2, 3};
        int[] expectedSwaps = {6, 6};
        for (int i = 0; i < swapInputs.length; i++) {
            number++;
            int n = swapInputs[i].length;
            int swaps = rotateLeftCountSwaps(swapInputs[i], swapKs[i]);
            check(number, swaps == expectedSwaps[i], "swaps for n=" + n + ", k=" + swapKs[i] + " | Expected: "
                    + expectedSwaps[i] + ", Got: " + swaps);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
