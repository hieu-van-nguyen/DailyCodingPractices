/*
 * This problem was asked by Etsy.
 *
 * Given an array of numbers N and an integer k, your task is to split N into
 * k partitions such that the maximum sum of any partition is minimized.
 * Return this sum.
 *
 * For example, given N = [5, 1, 2, 7, 3, 4] and k = 3, you should return 8,
 * since the optimal partition is [5, 1, 2], [7], [3, 4]
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class SplitArrayMinLargestSum {

    private SplitArrayMinLargestSum() {
    }

    /**
     * Binary search on the answer. The partitions are contiguous pieces of the array in order (as in the prompt's
     * example) and every piece is non-empty. For a candidate limit L, a greedy scan can tell whether the array
     * fits into at most k pieces each summing to at most L: start a new piece only when the next number would
     * push the current one past L. Feasibility only improves as L grows, so binary search the smallest feasible L
     * between max(nums) (a piece must hold the biggest number) and sum(nums) (one piece holds everything). Using
     * exactly k pieces is always possible whenever at most k are needed and k <= nums.length, because a piece can
     * be split without raising the maximum.
     *
     * <p>Numbers must be non-negative integers; k must satisfy 1 <= k <= nums.length. Otherwise
     * {@link IllegalArgumentException} is thrown. Sums are computed as longs.
     *
     * <p>Time Complexity: O(n log(sum))
     * <p>Space Complexity: O(1)
     */
    public static long minLargestPartitionSum(int[] nums, int k) {
        if (k < 1 || k > nums.length) {
            throw new IllegalArgumentException("k must be between 1 and the length of the array");
        }
        for (int x : nums) {
            if (x < 0) {
                throw new IllegalArgumentException("numbers must be non-negative");
            }
        }

        long low = 0;
        long high = 0;
        for (int x : nums) {
            low = Math.max(low, x);
            high += x;
        }
        while (low < high) {
            long mid = low + (high - low) / 2;
            if (piecesNeeded(nums, mid) <= k) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }
        return low;
    }

    private static int piecesNeeded(int[] nums, long limit) {
        int pieces = 1;
        long current = 0;
        for (int x : nums) {
            if (current + x > limit) {
                pieces++;
                current = x;
            } else {
                current += x;
            }
        }
        return pieces;
    }

    /** Independent oracle: best[j][i] = smallest possible maximum when the first i numbers form j pieces. */
    public static long minLargestPartitionSumDp(int[] nums, int k) {
        int n = nums.length;
        long[] prefix = new long[n + 1];
        for (int i = 0; i < n; i++) {
            prefix[i + 1] = prefix[i] + nums[i];
        }

        long infinity = Long.MAX_VALUE;
        long[][] best = new long[k + 1][n + 1];
        for (long[] row : best) {
            Arrays.fill(row, infinity);
        }
        best[0][0] = 0;
        for (int j = 1; j <= k; j++) {
            for (int i = j; i <= n; i++) {
                for (int cut = j - 1; cut < i; cut++) {
                    if (best[j - 1][cut] == infinity) {
                        continue;
                    }
                    best[j][i] = Math.min(best[j][i], Math.max(best[j - 1][cut], prefix[i] - prefix[cut]));
                }
            }
        }
        return best[k][n];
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
            {5, 1, 2, 7, 3, 4},
            {7, 2, 5, 10, 8},
            {1, 2, 3, 4, 5},            // k = 1: one piece, the total
            {1, 2, 3, 4, 5},            // k = 5: one number per piece, the maximum
            {1},
            {0, 0, 0},
            {10, 10, 10, 10},
            {1, 4, 4},
            {2, 3, 1, 2, 4, 3},
        };
        int[] ks = {3, 2, 1, 5, 1, 2, 2, 3, 3};
        long[] expecteds = {8, 18, 15, 5, 1, 0, 20, 4, 6};

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            long result = minLargestPartitionSum(inputs[i], ks[i]);
            check(number, result == expecteds[i], "N=" + Arrays.toString(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        java.util.Random rng = new java.util.Random(63);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 400; round++) {
            int[] nums = new int[1 + rng.nextInt(9)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(16);
            }
            int k = 1 + rng.nextInt(nums.length);
            if (minLargestPartitionSum(nums, k) != minLargestPartitionSumDp(nums, k)) {
                bad.add(Arrays.toString(nums) + ", k=" + k);
            }
        }
        check(number, bad.isEmpty(), "400 seeded random cases match the O(n^2 k) DP | Bad: " + bad);

        int[][] badNums = {{1, 2}, {1, 2}, {1, -2, 3}};
        int[] badKs = {0, 3, 2};
        for (int i = 0; i < badNums.length; i++) {
            number++;
            boolean threw = false;
            try {
                minLargestPartitionSum(badNums[i], badKs[i]);
            } catch (IllegalArgumentException e) {
                threw = true;
            }
            check(number, threw, "N=" + Arrays.toString(badNums[i]) + ", k=" + badKs[i]
                    + " raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
