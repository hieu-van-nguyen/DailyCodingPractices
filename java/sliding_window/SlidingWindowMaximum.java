/*
 * This problem was asked by Google.
 *
 * Given an array of integers and a number k, where 1 <= k <= length of the
 * array, compute the maximum values of each subarray of length k.
 *
 * For example, given array = [10, 5, 2, 7, 8, 7] and k = 3, we should get:
 * [10, 7, 8, 8], since:
 *
 * 10 = max(10, 5, 2)
 * 7 = max(5, 2, 7)
 * 8 = max(2, 7, 8)
 * 8 = max(7, 8, 7)
 *
 * Do this in O(n) time and O(k) space. You can modify the input array
 * in-place and you do not need to store the results. You can simply print
 * them out as you compute them.
 */

import java.util.Arrays;
import java.util.Random;

public final class SlidingWindowMaximum {

    private SlidingWindowMaximum() {
    }

    /**
     * Monotonic decreasing deque of indices: before adding the current index, pop from the back any indices
     * whose values are &lt;= the current value (they can never be the max again while the current value is in
     * the window). Pop from the front any index that has fallen out of the window (done before the push, so at most k indices are ever held). The front of the deque is
     * always the max for the current window. The deque is a small circular buffer of capacity k, so the working
     * space really is O(k).
     *
     * <p>Returns an empty array for an empty input, k &lt;= 0, or k larger than the array.
     *
     * <p>Time Complexity: O(n) - each index is pushed and popped at most once
     * <p>Space Complexity: O(k) working space (the deque holds at most k indices); the returned array is
     * O(n-k+1) and not counted toward the problem's O(k) bound
     */
    public static int[] slidingWindowMaximum(int[] nums, int k) {
        if (nums.length == 0 || k <= 0 || k > nums.length) {
            return new int[0];
        }

        int[] window = new int[k];              // circular buffer of indices, values in decreasing order
        int head = 0;
        int size = 0;
        int[] result = new int[nums.length - k + 1];

        for (int i = 0; i < nums.length; i++) {
            if (size > 0 && window[head] <= i - k) {          // front index has fallen out of the window
                head = (head + 1) % k;
                size--;
            }
            while (size > 0 && nums[window[(head + size - 1) % k]] <= nums[i]) {
                size--;
            }
            window[(head + size) % k] = i;
            size++;

            if (i >= k - 1) {
                result[i - k + 1] = nums[window[head]];
            }
        }

        return result;
    }

    /** Independent oracle: scan every window. */
    public static int[] slidingWindowMaximumBruteForce(int[] nums, int k) {
        if (nums.length == 0 || k <= 0 || k > nums.length) {
            return new int[0];
        }
        int[] result = new int[nums.length - k + 1];
        for (int start = 0; start < result.length; start++) {
            int max = nums[start];
            for (int i = start + 1; i < start + k; i++) {
                max = Math.max(max, nums[i]);
            }
            result[start] = max;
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
            {10, 5, 2, 7, 8, 7},
            {1, 2, 3, 4, 5},
            {5, 4, 3, 2, 1},
            {9},
            {4, 4, 4, 4},
            {1, 3, -1, -3, 5, 3, 6, 7},
        };
        int[] ks = {3, 1, 5, 1, 2, 3};
        int[][] expecteds = {
            {10, 7, 8, 8},
            {1, 2, 3, 4, 5},
            {5},
            {9},
            {4, 4, 4},
            {3, 3, 5, 5, 6, 7},
        };

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            int[] result = slidingWindowMaximum(inputs[i].clone(), ks[i]);
            check(number, Arrays.equals(result, expecteds[i]), "Input: " + Arrays.toString(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + Arrays.toString(expecteds[i]) + ", Got: " + Arrays.toString(result));
        }

        // Extra (Java): degenerate arguments return an empty array.
        number++;
        check(number, slidingWindowMaximum(new int[0], 3).length == 0 && slidingWindowMaximum(new int[]{1, 2}, 0).length == 0
                && slidingWindowMaximum(new int[]{1, 2}, 3).length == 0, "empty input, k <= 0 and k > n give an empty result");

        // Extra (Java): seeded random arrays match the brute-force oracle (including negatives and extremes).
        number++;
        Random rng = new Random(71);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            int[] nums = new int[1 + rng.nextInt(20)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(9) - 4;
            }
            if (round % 50 == 0) {
                nums[0] = Integer.MIN_VALUE;
                nums[nums.length - 1] = Integer.MAX_VALUE;
            }
            int k = 1 + rng.nextInt(nums.length);
            if (!Arrays.equals(slidingWindowMaximum(nums, k), slidingWindowMaximumBruteForce(nums, k))) {
                bad++;
            }
        }
        check(number, bad == 0, "1000 seeded random arrays match the brute-force oracle | Bad: " + bad);

        // Extra (Java): large input runs in linear time.
        number++;
        int n = 1_000_000;
        int[] big = new int[n];
        for (int i = 0; i < n; i++) {
            big[i] = (int) (((long) i * 7919) % 10007);
        }
        int[] maxima = slidingWindowMaximum(big, 1000);
        int[] firstWindow = slidingWindowMaximumBruteForce(Arrays.copyOfRange(big, 0, 1000), 1000);
        int[] lastWindow = slidingWindowMaximumBruteForce(Arrays.copyOfRange(big, n - 1000, n), 1000);
        check(number, maxima.length == n - 999 && maxima[0] == firstWindow[0] && maxima[maxima.length - 1] == lastWindow[0],
                n + " elements with a window of 1000 (first and last windows checked)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
