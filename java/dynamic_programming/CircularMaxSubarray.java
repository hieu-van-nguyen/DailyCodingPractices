/*
 * This problem was asked by Facebook.
 *
 * Given a circular array, compute its maximum subarray sum in O(n) time. A
 * subarray can be empty, and in this case the sum is 0.
 *
 * For example, given [8, -1, 3, 4], return 15 as we choose the numbers 3,
 * 4, and 8 where the 8 is obtained from wrapping around.
 *
 * Given [-4, 5, 1, 0], return 6 as we choose the numbers 5 and 1
 */

import java.util.Arrays;
import java.util.Random;

public final class CircularMaxSubarray {

    private CircularMaxSubarray() {
    }

    /**
     * A best circular subarray is either an ordinary one, or one that wraps around the ends; the elements it
     * leaves out form an ordinary contiguous block in the middle. Maximising the wrapped sum is therefore
     * total - (minimum ordinary subarray sum). So run Kadane twice, once for the maximum and once for the
     * minimum, with empty subarrays allowed (each starts from 0), and take max(maxSum, total - minSum).
     *
     * <p>Empty is allowed, so the answer is never negative: with all-negative input the minimum block is the
     * whole array and the wrapped candidate is 0, matching the empty subarray. A subarray never uses an element
     * twice, since it excludes the (possibly empty) middle block.
     *
     * <p>Sums are computed in long, so int inputs of any realistic length cannot overflow.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long maxCircularSubarraySum(int[] nums) {
        long total = 0;
        long maxEnding = 0;
        long minEnding = 0;
        long maxSum = 0;
        long minSum = 0;
        for (int x : nums) {
            total += x;
            maxEnding = Math.max(0, maxEnding + x);
            minEnding = Math.min(0, minEnding + x);
            maxSum = Math.max(maxSum, maxEnding);
            minSum = Math.min(minSum, minEnding);
        }
        return Math.max(maxSum, total - minSum);
    }

    /** Independent oracle: every start and every length 0..n, wrapping with modulo. */
    public static long maxCircularSubarraySumBruteForce(int[] nums) {
        int n = nums.length;
        long best = 0;
        for (int start = 0; start < n; start++) {
            long running = 0;
            for (int length = 0; length < n; length++) {
                running += nums[(start + length) % n];
                best = Math.max(best, running);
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
            {8, -1, 3, 4},
            {-4, 5, 1, 0},
            {-3, -1, -2},                   // empty subarray beats any negative one
            {},
            {5},
            {-5},
            {1, 2, 3},                      // the whole circle
            {5, -3, 5},                     // wraps: 5 + 5
            {3, -2, 2, -3},
            {-2, 4, -5, 4, -5, 9, 4},       // 9 + 4 + (wrap) 4 + ... hand-checked below
        };
        long[] expecteds = {15, 6, 0, 0, 5, 0, 6, 10, 3, 15};

        int testNumber = 0;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            long result = maxCircularSubarraySum(inputs[i]);
            check(testNumber, result == expecteds[i],
                    "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(15);
        int bad = 0;
        for (int round = 0; round < 600; round++) {
            int[] nums = new int[rng.nextInt(11)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(13) - 6;
            }
            if (maxCircularSubarraySum(nums) != maxCircularSubarraySumBruteForce(nums)) {
                bad++;
            }
        }
        check(testNumber, bad == 0, "600 seeded random arrays match the circular brute force | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
