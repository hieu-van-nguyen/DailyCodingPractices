/*
 * This problem was asked by Amazon.
 *
 * Given a sorted array, find the smallest positive integer that is not the
 * sum of a subset of the array.
 *
 * For example, for the input [1, 2, 3, 10], you should return 7.
 *
 * Do this in O(N) time
 */

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

public final class SmallestUnreachableSum {

    private SmallestUnreachableSum() {
    }

    /**
     * Keep {@code reach} = the smallest positive integer not yet buildable, i.e. every sum 1..reach-1 can be
     * formed from the elements seen so far. The next element x (sorted, so no later one is smaller) either
     * extends that range or doesn't:
     * <ul>
     * <li>x &lt;= reach: x together with the sums 1..reach-1 reaches every value up to reach - 1 + x, so
     * reach grows by x;</li>
     * <li>x &gt; reach: nothing at all can form {@code reach} (every remaining element is larger), so the
     * answer is reach.</li>
     * </ul>
     * Starting from reach = 1, the final value is the answer. The result is a {@code long} (the sum of the
     * elements can exceed the int range).
     *
     * <p>The array must be sorted ascending and contain no negative numbers (zeros are harmless and ignored);
     * otherwise {@link IllegalArgumentException} is thrown.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long smallestUnreachableSum(int[] sortedNums) {
        int previous = 0;
        for (int x : sortedNums) {
            if (x < 0 || x < previous) {
                throw new IllegalArgumentException("array must be sorted ascending and non-negative");
            }
            previous = x;
        }

        long reach = 1;
        for (int x : sortedNums) {
            if (x > reach) {
                break;
            }
            reach += x;
        }
        return reach;
    }

    /** Independent oracle: build every subset sum, then find the first missing positive integer. */
    public static long smallestUnreachableSumBruteForce(int[] nums) {
        Set<Long> sums = new HashSet<>();
        sums.add(0L);
        for (int x : nums) {
            Set<Long> shifted = new HashSet<>();
            for (long s : sums) {
                shifted.add(s + x);
            }
            sums.addAll(shifted);
        }
        long candidate = 1;
        while (sums.contains(candidate)) {
            candidate++;
        }
        return candidate;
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
            {1, 2, 3, 10},
            {},
            {1},
            {2},                      // 1 can't be formed
            {1, 1, 1, 1},
            {1, 2, 4, 8},
            {1, 2, 5, 10, 20, 40},
            {1, 3, 6, 10, 11, 15},
            {0, 0, 1, 2},
            {1, 1, 3, 4},
        };
        long[] expecteds = {7, 1, 2, 1, 5, 16, 4, 2, 4, 10};

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            long result = smallestUnreachableSum(inputs[i]);
            check(number, result == expecteds[i], "nums=" + Arrays.toString(inputs[i]) + " | Expected: "
                    + expecteds[i] + ", Got: " + result);
        }

        number++;
        java.util.Random rng = new java.util.Random(44);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            int[] nums = new int[rng.nextInt(10)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = rng.nextInt(13);
            }
            Arrays.sort(nums);
            if (smallestUnreachableSum(nums) != smallestUnreachableSumBruteForce(nums)) {
                bad++;
            }
        }
        check(number, bad == 0, "500 seeded random sorted arrays match the subset-sum oracle | Bad: " + bad);

        int[][] badInputs = {{3, 1, 2}, {-1, 2}};
        for (int[] badInput : badInputs) {
            number++;
            try {
                smallestUnreachableSum(badInput);
                check(number, false, Arrays.toString(badInput) + " | Expected: IllegalArgumentException");
            } catch (IllegalArgumentException e) {
                check(number, true, "invalid input " + Arrays.toString(badInput) + " raises IllegalArgumentException");
            }
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
