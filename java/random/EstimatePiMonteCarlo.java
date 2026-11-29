/*
 * This problem was asked by Google.
 *
 * The area of a circle is defined as pi*r^2. Estimate pi to 3 decimal places
 * using a Monte Carlo method.
 *
 * Hint: The basic equation of a circle is x^2 + y^2 = r^2.
 *
 * Note on precision: Monte Carlo error shrinks with roughly 1/sqrt(n), so
 * reliably nailing pi to 3 decimal places (error < 0.0005) needs on the order
 * of 1e7-1e8 samples, which is too slow for a quick inline test. The test
 * below uses a seeded RNG and a looser tolerance (~0.01) at a smaller, fast
 * sample size, which is enough to confirm the method converges correctly.
 */

import java.util.Random;
import java.util.concurrent.ThreadLocalRandom;

public final class EstimatePiMonteCarlo {

    private EstimatePiMonteCarlo() {
    }

    /** Same as {@link #estimatePi(long, Random)} with a thread-local random generator. */
    public static double estimatePi(long numSamples) {
        return estimatePi(numSamples, null);
    }

    /**
     * Throws random (x, y) points into the square [-1, 1] x [-1, 1] and counts how many land inside the
     * inscribed unit circle. The ratio of hits to total samples approximates (pi * r^2) / (2r)^2 = pi / 4.
     *
     * <p>A {@code null} rng means {@link ThreadLocalRandom}. Zero samples raise {@link ArithmeticException}
     * (division by zero, as in Python); a negative count raises {@link IllegalArgumentException} (Python would
     * quietly return 0.0).
     *
     * <p>Time Complexity: O(numSamples)
     * <p>Space Complexity: O(1)
     */
    public static double estimatePi(long numSamples, Random rng) {
        if (numSamples == 0) {
            throw new ArithmeticException("numSamples must not be zero");
        }
        if (numSamples < 0) {
            throw new IllegalArgumentException("numSamples must not be negative");
        }
        Random random = rng != null ? rng : ThreadLocalRandom.current();
        long inside = 0;

        for (long i = 0; i < numSamples; i++) {
            double x = -1 + 2 * random.nextDouble();   // uniform in [-1, 1)
            double y = -1 + 2 * random.nextDouble();
            if (x * x + y * y <= 1) {
                inside++;
            }
        }

        return 4.0 * inside / numSamples;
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
        Random rng = new Random(42);   // seeded for a deterministic, reproducible test
        double estimate = estimatePi(1_000_000, rng);

        double tolerance = 0.01;
        boolean passed = Math.abs(estimate - 3.14159) < tolerance;
        check(1, passed, "Estimate: " + String.format("%.4f", estimate) + " | Expected: ~3.14159 (+/- " + tolerance + ")");

        // Sanity check: a small sample should still land in a plausible range (loose regression guard, not a
        // strict convergence proof).
        double smallEstimate = estimatePi(1_000, rng);
        boolean reasonable = 2.5 < smallEstimate && smallEstimate < 3.8;
        check(2, reasonable, "Small-sample estimate in plausible range: " + String.format("%.4f", smallEstimate));

        // Extra Java checks: the default generator path, and the invalid sample counts.
        double defaultEstimate = estimatePi(200_000);
        check(3, Math.abs(defaultEstimate - Math.PI) < 0.05,
                "default (thread-local) generator also converges | Estimate: " + String.format("%.4f", defaultEstimate));

        boolean zeroRaises = false;
        boolean negativeRaises = false;
        try {
            estimatePi(0, rng);
        } catch (ArithmeticException expected) {
            zeroRaises = true;
        }
        try {
            estimatePi(-5, rng);
        } catch (IllegalArgumentException expected) {
            negativeRaises = true;
        }
        check(4, zeroRaises && negativeRaises, "zero samples raise ArithmeticException, negative samples IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
