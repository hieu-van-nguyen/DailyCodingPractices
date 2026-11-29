/*
 * This problem was asked by Facebook.
 *
 * There is an N by M matrix of zeroes. Given N and M, write a function to
 * count the number of ways of starting at the top-left corner and getting
 * to the bottom-right corner. You can only move right or down.
 *
 * For example, given a 2 by 2 matrix, you should return 2, since there are
 * two ways to get to the bottom-right:
 *
 * Right, then down
 * Down, then right
 * Given a 5 by 5 matrix, there are 70 ways to get to the bottom-right.
 */

import java.math.BigInteger;

public final class UniquePaths {

    private UniquePaths() {
    }

    /**
     * The number of ways to reach cell (r, c) is the number of ways to reach the cell above it plus the number of
     * ways to reach the cell to its left (those are the only two moves that lead here). Row 0 and column 0 can
     * only be reached one way each (a straight line of rights or downs), seeding the DP.
     *
     * <p>Only the previous row is ever needed, so the table collapses to a single rolling row of width m.
     *
     * <p>The answer is C(n + m - 2, n - 1); it is a long, and {@code Math.addExact} turns a result beyond the long
     * range into an {@link ArithmeticException} instead of a silent wrap. n and m must be at least 1
     * (IllegalArgumentException otherwise; the Python version returns 1 for n = 0 and raises IndexError for m = 0,
     * neither of which is a meaningful grid).
     *
     * <p>Time Complexity: O(n * m)
     * <p>Space Complexity: O(m)
     */
    public static long uniquePaths(int n, int m) {
        if (n < 1 || m < 1) {
            throw new IllegalArgumentException("n and m must be at least 1");
        }
        long[] row = new long[m];
        java.util.Arrays.fill(row, 1);
        for (int r = 1; r < n; r++) {
            for (int c = 1; c < m; c++) {
                row[c] = Math.addExact(row[c], row[c - 1]);
            }
        }
        return row[m - 1];
    }

    /** Independent oracle: the closed form C(n + m - 2, n - 1) with exact big integers. */
    public static BigInteger uniquePathsBinomial(int n, int m) {
        BigInteger result = BigInteger.ONE;
        int k = Math.min(n, m) - 1;
        int top = n + m - 2;
        for (int i = 1; i <= k; i++) {
            result = result.multiply(BigInteger.valueOf(top - k + i)).divide(BigInteger.valueOf(i));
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
        int[][] cases = {
            {2, 2, 2},
            {5, 5, 70},
            {1, 1, 1},      // single cell, already at destination
            {1, 5, 1},      // single row -- only one path (all rights)
            {5, 1, 1},      // single column -- only one path (all downs)
            {3, 7, 28},     // C(8,2) = 28
        };
        int number = 0;
        for (int[] c : cases) {
            number++;
            long result = uniquePaths(c[0], c[1]);
            check(number, result == c[2], "uniquePaths(" + c[0] + ", " + c[1] + ") | Expected: " + c[2]
                    + ", Got: " + result);
        }

        number++;
        int mismatches = 0;
        for (int n = 1; n <= 30; n++) {
            for (int m = 1; m <= 30; m++) {
                if (!BigInteger.valueOf(uniquePaths(n, m)).equals(uniquePathsBinomial(n, m))) {
                    mismatches++;
                }
            }
        }
        check(number, mismatches == 0, "every n, m in 1..30 matches the closed form C(n + m - 2, n - 1) | Mismatches: "
                + mismatches);

        number++;
        boolean overflowDetected;
        try {
            uniquePaths(70, 70);
            overflowDetected = false;
        } catch (ArithmeticException expected) {
            overflowDetected = true;
        }
        boolean invalidRejected;
        try {
            uniquePaths(0, 3);
            invalidRejected = false;
        } catch (IllegalArgumentException expected) {
            invalidRejected = true;
        }
        boolean largestFits = uniquePaths(34, 34) == uniquePathsBinomial(34, 34).longValueExact();
        check(number, overflowDetected && invalidRejected && largestFits,
                "a result beyond the long range throws ArithmeticException, C(66, 33) still fits, "
                        + "and n < 1 throws IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
