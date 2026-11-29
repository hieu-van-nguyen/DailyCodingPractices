/*
 * Given a real number n, find the square root of n. For example, given
 * n = 9, return 3
 */

public final class SqrtReal {

    private SqrtReal() {
    }

    /**
     * Binary search on the answer. For n &gt;= 1 the root lies in [0, n]; for 0 &lt;= n &lt; 1 the root is
     * <em>larger</em> than n (sqrt(0.25) = 0.5), so the upper bound must be 1, not n. Starting from
     * hi = max(1, n) covers both cases. A fixed iteration count (200 halvings, far more than the ~60 needed to
     * exhaust double precision for moderate n) avoids the infinite loops an epsilon-based stop condition can
     * hit on floats. (For astronomically large n, beyond about 1e60, 200 halvings are no longer enough to
     * reach full precision.)
     *
     * <p>Throws {@link IllegalArgumentException} for negative or non-finite input (NaN, infinities).
     *
     * <p>Time Complexity: O(1) -- a fixed number of iterations
     * <p>Space Complexity: O(1)
     */
    public static double sqrtReal(double n) {
        if (Double.isNaN(n) || Double.isInfinite(n) || n < 0) {
            throw new IllegalArgumentException("n must be a non-negative finite number");
        }
        if (n == 0) {
            return 0.0;
        }

        double lo = 0.0;
        double hi = Math.max(1.0, n);
        for (int i = 0; i < 200; i++) {
            double mid = (lo + hi) / 2;
            if (mid * mid > n) {
                hi = mid;
            } else {
                lo = mid;
            }
        }
        return (lo + hi) / 2;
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
        double[][] testCases = {
            {9, 3.0},
            {2, 1.4142135623730951},
            {0.25, 0.5},             // n < 1: the root is larger than n
            {0.01, 0.1},
            {0, 0.0},
            {1, 1.0},
            {1e12, 1e6},
            {1e-8, 1e-4},
            {16.0, 4.0},
        };

        int number = 0;
        for (double[] testCase : testCases) {
            number++;
            double result = sqrtReal(testCase[0]);
            boolean ok = Math.abs(result - testCase[1]) <= 1e-12 * Math.max(testCase[1], 1e-300);
            check(number, ok, "sqrtReal(" + testCase[0] + ") | Expected: " + testCase[1] + ", Got: " + result);
        }

        for (double bad : new double[]{-4, Double.POSITIVE_INFINITY}) {
            number++;
            try {
                sqrtReal(bad);
                check(number, false, "sqrtReal(" + bad + ") | Expected: IllegalArgumentException, Got: no exception");
            } catch (IllegalArgumentException e) {
                check(number, true, "sqrtReal(" + bad + ") raises IllegalArgumentException");
            }
        }

        // Java-specific extras: NaN is non-finite too, and the result agrees with Math.sqrt over a range of inputs.
        number++;
        boolean nanRejected = false;
        try {
            sqrtReal(Double.NaN);
        } catch (IllegalArgumentException e) {
            nanRejected = true;
        }
        check(number, nanRejected, "sqrtReal(NaN) raises IllegalArgumentException");

        number++;
        java.util.Random rng = new java.util.Random(7);
        int bad = 0;
        for (int round = 0; round < 2000; round++) {
            double n = Math.pow(10, rng.nextDouble() * 24 - 12);
            double expected = Math.sqrt(n);
            if (Math.abs(sqrtReal(n) - expected) > 1e-12 * expected) {
                bad++;
            }
        }
        check(number, bad == 0, "2000 seeded random inputs between 1e-12 and 1e12 agree with Math.sqrt | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
