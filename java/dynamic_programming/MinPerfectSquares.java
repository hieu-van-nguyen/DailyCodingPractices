/*
 * This problem was asked by Facebook.
 *
 * Given a positive integer n, find the smallest number of squared integers
 * which sum to n.
 *
 * For example, given n = 13, return 2 since 13 = 3^2 + 2^2 = 9 + 4.
 *
 * Given n = 27, return 3 since 27 = 3^2 + 3^2 + 3^2 = 9 + 9 + 9.
 *
 * This problem was asked by Uber.
 *
 * Write a program that determines the smallest number of perfect squares that
 * sum up to N.
 *
 * Here are a few examples:
 *
 * Given N = 4, return 1 (4)
 * Given N = 17, return 2 (16 + 1)
 * Given N = 18, return 2 (9 + 9)
 */

public final class MinPerfectSquares {

    private MinPerfectSquares() {
    }

    /** Integer square root: the largest r with r * r &lt;= n (n must be non-negative). */
    private static long isqrt(long n) {
        long r = (long) Math.sqrt((double) n);
        while (r * r > n) {
            r--;
        }
        while ((r + 1) * (r + 1) <= n) {
            r++;
        }
        return r;
    }

    /**
     * best[k] is the fewest perfect squares summing to k:
     * best[k] = 1 + min(best[k - s*s]) over squares s*s &lt;= k. (Lagrange's
     * four-square theorem guarantees the answer is never more than 4.)
     *
     * <p>Throws {@link IllegalArgumentException} for n &lt; 0; n = 0 needs zero squares.
     *
     * <p>Time Complexity: O(n * sqrt(n))
     * <p>Space Complexity: O(n)
     */
    public static int minSquares(int n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }
        int[] best = new int[n + 1];
        for (int k = 1; k <= n; k++) {
            int min = Integer.MAX_VALUE;
            for (int s = 1; s * s <= k; s++) {
                min = Math.min(min, best[k - s * s]);
            }
            best[k] = 1 + min;
        }
        return best[n];
    }

    /**
     * Number theory instead of a table (Lagrange's four-square theorem plus
     * Legendre's three-square theorem), O(sqrt(n)) time and O(1) space:
     * <ul>
     * <li>0 if n = 0;</li>
     * <li>1 if n is itself a perfect square;</li>
     * <li>4 if n has the form 4^a * (8b + 7): strip factors of 4, and if the
     * remainder is 7 mod 8 it is NOT a sum of three squares, so it needs four;</li>
     * <li>2 if n = x^2 + y^2 for some x (try each x up to sqrt(n));</li>
     * <li>otherwise 3.</li>
     * </ul>
     * Throws {@link IllegalArgumentException} for n &lt; 0. Works for any non-negative long.
     *
     * <p>Time Complexity: O(sqrt(n))
     * <p>Space Complexity: O(1)
     */
    public static int minSquaresFast(long n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }
        if (n == 0) {
            return 0;
        }
        long root = isqrt(n);
        if (root * root == n) {
            return 1;
        }
        long rest = n;
        while (rest % 4 == 0) {
            rest /= 4;
        }
        if (rest % 8 == 7) {
            return 4;
        }
        for (long x = 1; x <= root; x++) {
            long remainder = n - x * x;
            long r = isqrt(remainder);
            if (r * r == remainder) {
                return 2;
            }
        }
        return 3;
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
        int[][] testCases = {
            {13, 2},
            {27, 3},
            {0, 0},
            {1, 1},
            {2, 2},         // 1 + 1
            {4, 1},         // a perfect square
            {7, 4},         // 4 + 1 + 1 + 1 -- needs the full four
            {12, 3},        // 4 + 4 + 4
            {100, 1},
            {99, 3},        // 81 + 9 + 9
            {6175, 4},      // of the form 4^a (8b + 7) -> needs four
        };

        int testNumber = 0;
        for (int[] tc : testCases) {
            testNumber++;
            int result = minSquares(tc[0]);
            check(testNumber, result == tc[1], "minSquares(" + tc[0] + ") | Expected: " + tc[1] + ", Got: " + result);
        }

        // Lagrange: nothing needs more than 4.
        testNumber++;
        int worst = 0;
        for (int n = 0; n < 300; n++) {
            worst = Math.max(worst, minSquares(n));
        }
        check(testNumber, worst == 4, "no n below 300 needs more than 4 squares | Max: " + worst);

        int[][] second = {{4, 1}, {17, 2}, {18, 2}};   // the second prompt's examples
        for (int[] tc : second) {
            testNumber++;
            int result = minSquares(tc[0]);
            int fast = minSquaresFast(tc[0]);
            check(testNumber, result == tc[1] && tc[1] == fast, "second prompt: N = " + tc[0] + " | Expected: " + tc[1]
                    + ", Got: " + result + ", number theory: " + fast);
        }

        testNumber++;
        java.util.List<Integer> bad = new java.util.ArrayList<>();
        for (int n = 0; n < 3000; n++) {
            if (minSquares(n) != minSquaresFast(n)) {
                bad.add(n);
            }
        }
        check(testNumber, bad.isEmpty(), "the O(sqrt n) number-theory version equals the DP for every n below 3000 | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        testNumber++;
        long pow4 = 1L << 40;   // 4^20
        int hugeA = minSquaresFast(1_000_000_000_000L + 7);
        check(testNumber, hugeA >= 1 && hugeA <= 4 && minSquaresFast(pow4 * 7) == 4 && minSquaresFast(100_000_000_000_000L) == 1,
                "huge n (10^12 + 7, 7 * 4^20, 10^14) need no table");

        testNumber++;
        boolean raised = false;
        try {
            minSquaresFast(-1);
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(testNumber, raised, "n=-1 raises IllegalArgumentException (fast version)");

        testNumber++;
        raised = false;
        try {
            minSquares(-1);
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(testNumber, raised, "n=-1 raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
