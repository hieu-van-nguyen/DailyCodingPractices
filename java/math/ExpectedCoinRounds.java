/*
 * This problem was asked by Microsoft.
 *
 * You have n fair coins and you flip them all at the same time. Any that
 * come up tails you set aside.
 *
 * The ones that come up heads you flip again. How many rounds do you
 * expect to play before only one coin remains?
 *
 * Write a function that, given n, returns the number of rounds you'd
 * expect to play until one coin remains.
 */

import java.util.Random;

public final class ExpectedCoinRounds {

    private ExpectedCoinRounds() {
    }

    /**
     * Exact expectation by recursion on the number of coins left.
     *
     * <p>Interpretation: play stops as soon as <em>at most one</em> coin remains. (A round can knock out every
     * remaining coin, e.g. two coins both landing tails; the prompt doesn't say what happens then, and "stop when
     * no more than one coin is left" is the simplest consistent reading.) So E(0) = E(1) = 0.
     *
     * <p>For m &gt;= 2 coins, each round leaves k of them with probability C(m, k) / 2^m, so
     * E(m) = 1 + sum_k C(m, k) / 2^m * E(k). The k = m term is E(m) itself (no coin was removed), so solving for
     * E(m) gives E(m) = (1 + sum_{k=1}^{m-1} C(m, k) / 2^m * E(k)) / (1 - 2^-m). Binomial weights are computed
     * with logarithms of factorials (Java has no lgamma, so a table of ln(i!) built by summation is used) so large
     * n doesn't overflow. The result grows like log2(n), matching the intuition that each round roughly halves
     * the coins.
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n)
     *
     * @throws IllegalArgumentException if n is negative
     */
    public static double expectedRounds(int n) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }
        double[] logFactorial = new double[n + 2];             // logFactorial[i] = ln(i!)
        for (int i = 2; i <= n + 1; i++) {
            logFactorial[i] = logFactorial[i - 1] + Math.log(i);
        }

        double[] expected = new double[n + 1];
        double ln2 = Math.log(2);
        for (int m = 2; m <= n; m++) {
            double total = 0.0;
            for (int k = 1; k < m; k++) {
                double weight = Math.exp(logFactorial[m] - logFactorial[k] - logFactorial[m - k] - m * ln2);
                total += weight * expected[k];
            }
            expected[m] = (1 + total) / (1 - Math.pow(2.0, -m));
        }
        return expected[n];
    }

    /** Direct simulation, used only as an independent cross-check. */
    public static int simulateRounds(int n, Random rng) {
        int rounds = 0;
        while (n > 1) {
            int heads = 0;
            for (int i = 0; i < n; i++) {
                if (rng.nextDouble() < 0.5) {
                    heads++;
                }
            }
            n = heads;
            rounds++;
        }
        return rounds;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean close(double a, double b) {
        return Math.abs(a - b) <= 1e-9;
    }

    public static void main(String[] args) {
        double result = expectedRounds(1);
        check(1, result == 0, "one coin needs no rounds | Expected: 0, Got: " + result);

        result = expectedRounds(0);
        check(2, result == 0, "no coins | Expected: 0, Got: " + result);

        // Two coins: play ends unless both land heads (prob 1/4), so the expected number of rounds is 1 / (3/4) = 4/3.
        result = expectedRounds(2);
        check(3, close(result, 4.0 / 3), "n=2 | Expected: " + 4.0 / 3 + ", Got: " + result);

        // Hand-derived: E(3) = (1 + 3 * (4/3) / 8) / (7/8) = 12/7.
        result = expectedRounds(3);
        check(4, close(result, 12.0 / 7), "n=3 | Expected: " + 12.0 / 7 + ", Got: " + result);

        try {
            expectedRounds(-1);
            check(5, false, "n=-1 | Expected: IllegalArgumentException, Got: no exception");
        } catch (IllegalArgumentException e) {
            check(5, true, "n=-1 raises IllegalArgumentException");
        }

        result = expectedRounds(1024);
        check(6, 9.5 < result && result < 10.5, "n=1024 is about log2(1024)=10 | Expected: 9.5 < E < 10.5, Got: " + result);

        // Cross-check the recursion against an independent Monte Carlo simulation. The generator is seeded, so this
        // is deterministic.
        Random rng = new Random(12345);
        int trials = 20000;
        long totalRounds = 0;
        for (int t = 0; t < trials; t++) {
            totalRounds += simulateRounds(8, rng);
        }
        double simulated = (double) totalRounds / trials;
        double exact = expectedRounds(8);
        check(7, Math.abs(simulated - exact) < 0.05, "n=8 simulation (seeded) vs recursion | Exact: "
                + String.format("%.4f", exact) + ", Simulated: " + String.format("%.4f", simulated));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
