/*
 * This problem was asked by Uber.
 *
 * Given an array of integers, return a new array such that each element at
 * index i of the new array is the product of all the numbers in the original
 * array except the one at i.
 *
 * For example, if our input was [1, 2, 3, 4, 5], the expected output would be
 * [120, 60, 40, 30, 24]. If our input was [3, 2, 1], the expected output
 * would be [2, 3, 6].
 *
 * Follow-up: what if you can't use division?
 */

import java.math.BigInteger;
import java.util.Arrays;

public final class ProductExceptSelf {

    private ProductExceptSelf() {
    }

    /**
     * No-division solution (the follow-up): for each index, the answer is the product of everything to its left times
     * the product of everything to its right. Build a prefix-product pass and a suffix-product pass and combine them.
     *
     * <p>Values are longs. Python integers never overflow, so the products are computed exactly with BigInteger and
     * each answer is converted back with longValueExact: an answer that does not fit in a long throws
     * ArithmeticException instead of silently wrapping (an intermediate product that is too big does not matter when
     * the final answer, for example one multiplied by a zero, fits).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1) extra (output array not counted)
     */
    public static long[] productExceptSelf(long[] nums) {
        int n = nums.length;
        BigInteger[] result = new BigInteger[n];

        BigInteger prefix = BigInteger.ONE;
        for (int i = 0; i < n; i++) {
            result[i] = prefix;
            prefix = prefix.multiply(BigInteger.valueOf(nums[i]));
        }

        BigInteger suffix = BigInteger.ONE;
        for (int i = n - 1; i >= 0; i--) {
            result[i] = result[i].multiply(suffix);
            suffix = suffix.multiply(BigInteger.valueOf(nums[i]));
        }

        long[] answer = new long[n];
        for (int i = 0; i < n; i++) {
            answer[i] = result[i].longValueExact();
        }
        return answer;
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
        long[][] inputs = {
                {1, 2, 3, 4, 5},
                {3, 2, 1},
                {1, 1},
                {0, 4, 3},              // single zero
                {0, 4, 0},              // two zeros
                {-1, 2, -3},            // negative numbers
        };
        long[][] expected = {
                {120, 60, 40, 30, 24},
                {2, 3, 6},
                {1, 1},
                {12, 0, 0},
                {0, 0, 0},
                {-6, 3, -2},
        };

        for (int i = 0; i < inputs.length; i++) {
            long[] result = productExceptSelf(inputs[i]);
            check(i + 1, Arrays.equals(result, expected[i]), "Input: " + Arrays.toString(inputs[i]) + " | Expected: "
                    + Arrays.toString(expected[i]) + ", Got: " + Arrays.toString(result));
        }

        int number = inputs.length + 1;
        long big = 1L << 40;
        boolean threw = false;
        try {
            productExceptSelf(new long[]{big, big, 3});
        } catch (ArithmeticException expectedException) {
            threw = true;
        }
        check(number++, threw, "an answer beyond the long range throws ArithmeticException instead of wrapping around");

        check(number++, Arrays.equals(productExceptSelf(new long[]{big, big, 5, 0, 0}), new long[]{0, 0, 0, 0, 0}),
                "two zeros make every answer 0 even though intermediate products exceed the long range (exact BigInteger arithmetic)");

        long[] large = {1L << 20, 1L << 20, 1L << 20};
        check(number++, Arrays.equals(productExceptSelf(large), new long[]{1L << 40, 1L << 40, 1L << 40}),
                "large but representable answers are exact");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
