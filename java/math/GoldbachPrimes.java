/*
 * This problem was asked by Alibaba.
 *
 * Given an even number (greater than 2), return two prime numbers whose sum
 * will be equal to the given number.
 *
 * A solution will always exist. See Goldbach's conjecture.
 *
 * Example:
 *
 * Input: 4
 * Output: 2 + 2 = 4
 *
 * If there are more than one solution possible, return the
 * lexicographically smaller solution.
 *
 * If [a, b] is one solution with a <= b, and [c, d] is another solution
 * with c <= d, then
 *
 * [a, b] < [c, d]
 *
 * If a < c OR a==c AND b < d.
 */

import java.util.Arrays;

public final class GoldbachPrimes {

    private GoldbachPrimes() {
    }

    /**
     * Trial-division primality test (odd divisors up to the square root).
     *
     * <p>Time Complexity: O(sqrt(n))
     * <p>Space Complexity: O(1)
     */
    public static boolean isPrime(long n) {
        if (n < 2) {
            return false;
        }
        if (n % 2 == 0) {
            return n == 2;
        }
        for (long divisor = 3; divisor * divisor <= n; divisor += 2) {
            if (n % divisor == 0) {
                return false;
            }
        }
        return true;
    }

    /**
     * Iterate the smaller addend {@code a} upward from 2; the first a for which both a and n - a are prime is,
     * by construction, the lexicographically smallest pair (smallest a wins, and b = n - a is then forced).
     *
     * <p>Returns {a, n - a}, or null if no pair exists (unreachable if Goldbach's conjecture holds for n).
     * Throws {@link IllegalArgumentException} if n is not an even number greater than 2.
     *
     * <p>Time Complexity: O(n * sqrt(n)) worst case (trial-division primality)
     * <p>Space Complexity: O(1)
     */
    public static long[] goldbachPair(long n) {
        if (n <= 2 || n % 2 != 0) {
            throw new IllegalArgumentException("n must be an even number greater than 2");
        }

        for (long a = 2; a <= n / 2; a++) {
            if (isPrime(a) && isPrime(n - a)) {
                return new long[]{a, n - a};
            }
        }

        return null;  // unreachable if Goldbach's conjecture holds for n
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
        long[][] testCases = {
            {4, 2, 2},
            {6, 3, 3},
            {10, 3, 7},      // lexicographically smaller than (5, 5)
            {28, 5, 23},
            {98, 19, 79},
            {100, 3, 97},
        };

        int number = 0;
        for (long[] testCase : testCases) {
            number++;
            long[] expected = {testCase[1], testCase[2]};
            long[] result = goldbachPair(testCase[0]);
            check(number, Arrays.equals(result, expected), "goldbachPair(" + testCase[0] + ") | Expected: "
                    + Arrays.toString(expected) + ", Got: " + Arrays.toString(result));
        }

        for (long bad : new long[]{2, 7}) {
            number++;
            boolean raised = false;
            try {
                goldbachPair(bad);
            } catch (IllegalArgumentException e) {
                raised = true;
            }
            check(number, raised, "goldbachPair(" + bad + ") raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
