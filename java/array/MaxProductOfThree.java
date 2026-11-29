/*
 * This problem was asked by Facebook.
 *
 * Given a list of integers, return the largest product that can be made
 * by multiplying any three integers.
 *
 * For example, if the list is [-10, -10, 5, 2], we should return 500,
 * since that's -10 * -10 * 5.
 *
 * You can assume the list has at least three integers.
 */

import java.math.BigInteger;
import java.util.Arrays;

public final class MaxProductOfThree {

    private MaxProductOfThree() {
    }

    /**
     * The maximum product of three numbers is either the product of the three largest values, or the product of
     * the two smallest (most negative, so their product is a large positive) values times the single largest
     * value. Sorting makes both candidates O(1) to read off the ends of the array.
     *
     * <p>The input is not modified (a sorted copy is used). The result is a {@link BigInteger} because the
     * product of three ints can exceed a long (Python's int is arbitrary precision). Fewer than three numbers
     * violates the precondition and throws {@link IndexOutOfBoundsException} (the Python version fails with an
     * IndexError).
     *
     * <p>Time Complexity: O(n log n), dominated by the sort
     * <p>Space Complexity: O(n) for the sorted copy (O(log n) if sorting in place)
     */
    public static BigInteger maxProductOfThree(int[] nums) {
        if (nums.length < 3) {
            throw new IndexOutOfBoundsException("need at least three numbers, got " + nums.length);
        }
        int[] sorted = nums.clone();
        Arrays.sort(sorted);
        int n = sorted.length;
        BigInteger threeLargest = product(sorted[n - 1], sorted[n - 2], sorted[n - 3]);
        BigInteger twoSmallestAndLargest = product(sorted[0], sorted[1], sorted[n - 1]);
        return threeLargest.max(twoSmallestAndLargest);
    }

    private static BigInteger product(int a, int b, int c) {
        return BigInteger.valueOf(a).multiply(BigInteger.valueOf(b)).multiply(BigInteger.valueOf(c));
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
                {-10, -10, 5, 2},
                {1, 2, 3},
                {1, 2, 3, 4},
                {-1, -2, -3},         // all negative -- forced to take the least-negative product
                {-5, -6, 1, 2, 3},    // -5 * -6 * 3
                {0, 0, 2, 3},
        };
        long[] expected = {500, 6, 24, -6, 90, 0};

        int testNumber = 0;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            BigInteger result = maxProductOfThree(inputs[i]);
            check(testNumber, result.equals(BigInteger.valueOf(expected[i])),
                    "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        // Extra Java-specific checks (not in the Python suite): product larger than a long, and the precondition.
        testNumber++;
        BigInteger huge = maxProductOfThree(new int[]{Integer.MAX_VALUE, Integer.MAX_VALUE, Integer.MAX_VALUE});
        BigInteger hugeExpected = BigInteger.valueOf(Integer.MAX_VALUE).pow(3);
        check(testNumber, huge.equals(hugeExpected) && huge.bitLength() > 63,
                "products beyond the range of a long are computed exactly | Got: " + huge);

        testNumber++;
        int[] original = {3, -1, 2, -4};
        maxProductOfThree(original);
        check(testNumber, Arrays.equals(original, new int[]{3, -1, 2, -4}), "the input is not reordered");

        testNumber++;
        try {
            maxProductOfThree(new int[]{1, 2});
            check(testNumber, false, "fewer than three numbers | Expected: IndexOutOfBoundsException");
        } catch (IndexOutOfBoundsException e) {
            check(testNumber, true, "fewer than three numbers raise IndexOutOfBoundsException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
