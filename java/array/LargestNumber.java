/*
 * This problem was asked by Twitter.
 *
 * Given a list of numbers, create an algorithm that arranges them in order
 * to form the largest possible integer. For example, given
 * [10, 7, 76, 415], you should return 77641510.
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class LargestNumber {

    private LargestNumber() {
    }

    /**
     * Order the numbers by a pairwise rule: a goes before b when the text a + b is greater than b + a ("7" before
     * "76" because 776 &gt; 767; "9" before "91" because 991 &gt; 919). This comparison is a consistent total order,
     * so sorting with it and joining the result gives the largest concatenation. Comparing plain numbers or plain
     * strings would be wrong, because a prefix like "7" has to be treated as if it repeated itself ("76" vs "7":
     * the 7 wins at 776).
     *
     * <p>Returns a {@link BigInteger} (the concatenation can exceed any primitive type, mirroring Python's
     * arbitrary-precision int); an array of zeros gives 0 (not 000), and an empty array gives 0. Negative numbers
     * throw {@link IllegalArgumentException} because they have no digits to concatenate in the intended sense.
     *
     * <p>Time Complexity: O(n log n * d) for d digits per number
     * <p>Space Complexity: O(n * d)
     */
    public static BigInteger largestNumber(int[] nums) {
        for (int x : nums) {
            if (x < 0) {
                throw new IllegalArgumentException("numbers must be non-negative");
            }
        }

        List<String> texts = new ArrayList<>();
        for (int x : nums) {
            texts.add(Integer.toString(x));
        }
        texts.sort((a, b) -> (b + a).compareTo(a + b));
        if (texts.isEmpty()) {
            return BigInteger.ZERO;
        }
        return new BigInteger(String.join("", texts));
    }

    /** Independent oracle: try every ordering. */
    public static BigInteger largestNumberBruteForce(int[] nums) {
        if (nums.length == 0) {
            return BigInteger.ZERO;
        }
        BigInteger[] best = {null};
        permute(nums, new boolean[nums.length], new StringBuilder(), best);
        return best[0];
    }

    private static void permute(int[] nums, boolean[] used, StringBuilder prefix, BigInteger[] best) {
        int length = prefix.length();
        boolean complete = true;
        for (int i = 0; i < nums.length; i++) {
            if (used[i]) {
                continue;
            }
            complete = false;
            used[i] = true;
            prefix.append(nums[i]);
            permute(nums, used, prefix, best);
            prefix.setLength(length);
            used[i] = false;
        }
        if (complete) {
            BigInteger value = new BigInteger(prefix.toString());
            if (best[0] == null || value.compareTo(best[0]) > 0) {
                best[0] = value;
            }
        }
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
                {10, 7, 76, 415},
                {},
                {5},
                {0, 0, 0},
                {3, 30, 34, 5, 9},
                {1, 11, 111},
                {9, 91, 919},   // order 9, 919, 91
                {121, 12},
                {0, 10},
                {20, 1},
        };
        long[] expected = {77641510L, 0L, 5L, 0L, 9534330L, 111111L, 991991L, 12121L, 100L, 201L};

        int testNumber = 0;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            BigInteger result = largestNumber(inputs[i]);
            check(testNumber, result.equals(BigInteger.valueOf(expected[i])),
                    "nums=" + Arrays.toString(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(47);
        int[] pool = {0, 1, 2, 9, 10, 11, 12, 19, 21, 90, 91, 100, 121, 919};
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            int[] nums = new int[rng.nextInt(7)];
            for (int i = 0; i < nums.length; i++) {
                nums[i] = pool[rng.nextInt(pool.length)];
            }
            if (!largestNumber(nums).equals(largestNumberBruteForce(nums))) {
                bad.add(Arrays.toString(nums));
            }
        }
        check(testNumber, bad.isEmpty(),
                "300 seeded random lists (heavy on shared prefixes) match all-permutations | Bad: "
                        + bad.subList(0, Math.min(2, bad.size())));

        testNumber++;
        try {
            largestNumber(new int[]{3, -1});
            check(testNumber, false, "negative | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException e) {
            check(testNumber, true, "negative number raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
