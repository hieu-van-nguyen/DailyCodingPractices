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

#nullable enable

using System;
using System.Globalization;

namespace Dcp_random_EstimatePiMonteCarlo;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
        return (int)(seed >>> (48 - bits));
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }
}

public static class EstimatePiMonteCarlo
{
    /** Same as EstimatePi(long, JavaRandom) with a thread-local random generator (System.Random.Shared). */
    public static double EstimatePi(long numSamples)
    {
        return EstimatePi(numSamples, null);
    }

    /**
     * Throws random (x, y) points into the square [-1, 1] x [-1, 1] and counts how many land inside the
     * inscribed unit circle. The ratio of hits to total samples approximates (pi * r^2) / (2r)^2 = pi / 4.
     *
     * A null rng means System.Random.Shared. Zero samples raise ArithmeticException
     * (division by zero, as in Python); a negative count raises ArgumentException (Python would
     * quietly return 0.0).
     *
     * Time Complexity: O(numSamples)
     * Space Complexity: O(1)
     */
    public static double EstimatePi(long numSamples, JavaRandom? rng)
    {
        if (numSamples == 0)
        {
            throw new ArithmeticException("numSamples must not be zero");
        }
        if (numSamples < 0)
        {
            throw new ArgumentException("numSamples must not be negative");
        }
        Func<double> nextDouble;
        if (rng != null)
        {
            nextDouble = rng.NextDouble;
        }
        else
        {
            nextDouble = Random.Shared.NextDouble;
        }
        long inside = 0;

        for (long i = 0; i < numSamples; i++)
        {
            double x = -1 + 2 * nextDouble();   // uniform in [-1, 1)
            double y = -1 + 2 * nextDouble();
            if (x * x + y * y <= 1)
            {
                inside++;
            }
        }

        return 4.0 * inside / numSamples;
    }
}

public static class Program
{
    // --- Test Suite ---

    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        JavaRandom rng = new JavaRandom(42);   // seeded for a deterministic, reproducible test
        double estimate = EstimatePiMonteCarlo.EstimatePi(1_000_000, rng);

        double tolerance = 0.01;
        bool passed = Math.Abs(estimate - 3.14159) < tolerance;
        Check(1, passed, "Estimate: " + estimate.ToString("F4", CultureInfo.InvariantCulture) + " | Expected: ~3.14159 (+/- "
                + tolerance.ToString(CultureInfo.InvariantCulture) + ")");

        // Sanity check: a small sample should still land in a plausible range (loose regression guard, not a
        // strict convergence proof).
        double smallEstimate = EstimatePiMonteCarlo.EstimatePi(1_000, rng);
        bool reasonable = 2.5 < smallEstimate && smallEstimate < 3.8;
        Check(2, reasonable, "Small-sample estimate in plausible range: " + smallEstimate.ToString("F4", CultureInfo.InvariantCulture));

        // Extra checks: the default generator path, and the invalid sample counts.
        double defaultEstimate = EstimatePiMonteCarlo.EstimatePi(200_000);
        Check(3, Math.Abs(defaultEstimate - Math.PI) < 0.05,
                "default (thread-local) generator also converges | Estimate: " + defaultEstimate.ToString("F4", CultureInfo.InvariantCulture));

        bool zeroRaises = false;
        bool negativeRaises = false;
        try
        {
            EstimatePiMonteCarlo.EstimatePi(0, rng);
        }
        catch (ArithmeticException)
        {
            zeroRaises = true;
        }
        try
        {
            EstimatePiMonteCarlo.EstimatePi(-5, rng);
        }
        catch (ArgumentException)
        {
            negativeRaises = true;
        }
        Check(4, zeroRaises && negativeRaises, "zero samples raise ArithmeticException, negative samples ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
