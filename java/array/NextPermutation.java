/*
 * This problem was asked by Palantir.
 *
 * Given a number represented by a list of digits, find the next greater
 * permutation of a number, in terms of lexicographic ordering. If there is
 * not a greater permutation possible, return the permutation with the
 * lowest value/ordering.
 *
 * For example, the list [1,2,3] should return [1,3,2]. The list [1,3,2]
 * should return [2,1,3]. The list [3,2,1] should return [1,2,3].
 *
 * Can you perform the operation without allocating extra memory
 * (disregarding the input memory)?
 *
 * This problem was asked by IBM.
 *
 * Given an integer, find the next permutation of it in absolute order. For
 * example, given 48975, the next permutation would be 49578.
 *
 * (Same algorithm on the integer's digits: `nextPermutationOfInteger`.)
 */

import java.util.Arrays;
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public final class NextPermutation {

    private NextPermutation() {
    }

    /**
     * In place, O(1) extra space:
     * <ol>
     * <li>Scan from the right to find the first index i where digits[i] &lt; digits[i + 1] (the first place the
     * sequence stops being non-increasing from the right). Everything right of i is currently the highest possible
     * arrangement for those digits, so if no such i exists, the whole array is the highest permutation -- reverse it
     * entirely to wrap around to the lowest.</li>
     * <li>Otherwise, scan from the right again to find the smallest digit right of i that's still greater than
     * digits[i], swap them in (this is the smallest valid increase at position i).</li>
     * <li>Reverse everything right of i, turning that suffix (which was non-increasing) into its lowest arrangement
     * (non-decreasing), giving the smallest possible permutation greater than the input.</li>
     * </ol>
     *
     * <p>Mutates {@code digits} in place and also returns the same array for convenience.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static int[] nextPermutation(int[] digits) {
        int n = digits.length;
        int i = n - 2;
        while (i >= 0 && digits[i] >= digits[i + 1]) {
            i--;
        }

        if (i >= 0) {
            int j = n - 1;
            while (digits[j] <= digits[i]) {
                j--;
            }
            int tmp = digits[i];
            digits[i] = digits[j];
            digits[j] = tmp;
        }

        for (int lo = i + 1, hi = n - 1; lo < hi; lo++, hi--) {
            int tmp = digits[lo];
            digits[lo] = digits[hi];
            digits[hi] = tmp;
        }
        return digits;
    }

    /**
     * The smallest integer greater than n that uses exactly the same digits, or {@code null} if n is already the
     * largest arrangement (for example 321, or a single digit). Unlike the array version this does not wrap around:
     * the lowest arrangement can start with 0 and so isn't a sensible integer. Negative input throws
     * IllegalArgumentException. (Python ints are unbounded; here a result that does not fit in a long throws
     * ArithmeticException.)
     *
     * <p>Time Complexity: O(d), d = number of digits
     * <p>Space Complexity: O(d)
     */
    public static Long nextPermutationOfInteger(long n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }
        String text = Long.toString(n);
        int[] digits = new int[text.length()];
        for (int k = 0; k < digits.length; k++) {
            digits[k] = text.charAt(k) - '0';
        }
        int i = digits.length - 2;
        while (i >= 0 && digits[i] >= digits[i + 1]) {
            i--;
        }
        if (i < 0) {
            return null;
        }
        nextPermutation(digits);
        long result = 0;
        for (int d : digits) {
            result = Math.addExact(Math.multiplyExact(result, 10L), d);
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

    /** Oracle helper: collects every permutation of the characters that is a valid integer (no leading zero). */
    private static void permute(char[] chars, int k, Set<Long> out) {
        if (k == chars.length) {
            if (chars[0] != '0' || chars.length == 1) {
                out.add(Long.parseLong(new String(chars)));
            }
            return;
        }
        for (int i = k; i < chars.length; i++) {
            char t = chars[k];
            chars[k] = chars[i];
            chars[i] = t;
            permute(chars, k + 1, out);
            t = chars[k];
            chars[k] = chars[i];
            chars[i] = t;
        }
    }

    public static void main(String[] args) {
        int[][] inputs = {{1, 2, 3}, {1, 3, 2}, {3, 2, 1}, {1, 1, 5}, {1}, {2, 3, 1}};
        int[][] expected = {{1, 3, 2}, {2, 1, 3}, {1, 2, 3}, {1, 5, 1}, {1}, {3, 1, 2}};
        for (int i = 0; i < inputs.length; i++) {
            int[] original = inputs[i];
            int[] result = nextPermutation(original);
            boolean mutatedInPlace = result == original;
            check(i + 1, Arrays.equals(result, expected[i]) && mutatedInPlace,
                    "Expected: " + Arrays.toString(expected[i]) + ", Got: " + Arrays.toString(result)
                            + " | In-place: " + mutatedInPlace);
        }

        int number = inputs.length;
        long[] integerInputs = {48975, 123, 132, 321, 7, 1000, 115, 120, 99};
        Long[] integerExpected = {49578L, 132L, 213L, null, null, null, 151L, 201L, null};
        for (int i = 0; i < integerInputs.length; i++) {
            number++;
            Long result = nextPermutationOfInteger(integerInputs[i]);
            check(number, Objects.equals(result, integerExpected[i]), "integer " + integerInputs[i] + " | Expected: "
                    + integerExpected[i] + ", Got: " + result);
        }

        number++;
        java.util.List<Integer> bad = new java.util.ArrayList<>();
        for (int n = 0; n < 2000; n++) {
            Set<Long> perms = new HashSet<>();
            permute(Integer.toString(n).toCharArray(), 0, perms);
            Long oracle = null;
            for (long m : perms) {
                if (m > n && (oracle == null || m < oracle)) {
                    oracle = m;
                }
            }
            if (!Objects.equals(nextPermutationOfInteger(n), oracle)) {
                bad.add(n);
            }
        }
        check(number, bad.isEmpty(), "every integer 0..1999 matches a brute-force permutation oracle | Bad: "
                + bad.subList(0, Math.min(5, bad.size())));

        number++;
        boolean threw = false;
        try {
            nextPermutationOfInteger(-5);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(number, threw, "negative input raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
