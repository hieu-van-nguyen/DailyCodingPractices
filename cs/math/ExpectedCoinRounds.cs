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

#nullable enable

using System;
using System.Globalization;

namespace Dcp_math_ExpectedCoinRounds;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeded streams match Java.</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long seedValue)
    {
        seed = (seedValue ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + 0xBL) & Mask;
        return unchecked((int)(seed >>> (48 - bits)));
    }

    public double NextDouble()
    {
        long high = (long)Next(26) << 27;
        long low = Next(27);
        return (high + low) * (1.0 / (1L << 53));
    }
}

public static class ExpectedCoinRounds
{
    /**
     * Exact expectation by recursion on the number of coins left.
     *
     * Interpretation: play stops as soon as at most one coin remains. (A round can knock out every
     * remaining coin, e.g. two coins both landing tails; the prompt doesn't say what happens then, and "stop when
     * no more than one coin is left" is the simplest consistent reading.) So E(0) = E(1) = 0.
     *
     * For m >= 2 coins, each round leaves k of them with probability C(m, k) / 2^m, so
     * E(m) = 1 + sum_k C(m, k) / 2^m * E(k). The k = m term is E(m) itself (no coin was removed), so solving for
     * E(m) gives E(m) = (1 + sum_{k=1}^{m-1} C(m, k) / 2^m * E(k)) / (1 - 2^-m). Binomial weights are computed
     * with logarithms of factorials (a table of ln(i!) built by summation is used) so large
     * n doesn't overflow. The result grows like log2(n), matching the intuition that each round roughly halves
     * the coins.
     *
     * Time Complexity: O(n^2)
     * Space Complexity: O(n)
     *
     * Throws ArgumentException if n is negative.
     */
    public static double ExpectedRounds(int n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }
        double[] logFactorial = new double[n + 2];             // logFactorial[i] = ln(i!)
        for (int i = 2; i <= n + 1; i++)
        {
            logFactorial[i] = logFactorial[i - 1] + Math.Log(i);
        }

        double[] expected = new double[n + 1];
        double ln2 = Math.Log(2);
        for (int m = 2; m <= n; m++)
        {
            double total = 0.0;
            for (int k = 1; k < m; k++)
            {
                double weight = Math.Exp(logFactorial[m] - logFactorial[k] - logFactorial[m - k] - m * ln2);
                total += weight * expected[k];
            }
            expected[m] = (1 + total) / (1 - Math.Pow(2.0, -m));
        }
        return expected[n];
    }

    /// <summary>Direct simulation, used only as an independent cross-check.</summary>
    public static int SimulateRounds(int n, JavaRandom rng)
    {
        int rounds = 0;
        while (n > 1)
        {
            int heads = 0;
            for (int i = 0; i < n; i++)
            {
                if (rng.NextDouble() < 0.5)
                {
                    heads++;
                }
            }
            n = heads;
            rounds++;
        }
        return rounds;
    }
}

// --- Test Suite ---

public static class Program
{
    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    private static bool Close(double a, double b)
    {
        return Math.Abs(a - b) <= 1e-9;
    }

    /// <summary>Formats a double like Java's Double.toString for the common cases (integral values print as 1.0).</summary>
    private static string JavaDouble(double d)
    {
        if (double.IsNaN(d))
        {
            return "NaN";
        }
        if (double.IsInfinity(d))
        {
            return d > 0 ? "Infinity" : "-Infinity";
        }
        string s = d.ToString("R", CultureInfo.InvariantCulture);
        if (s.IndexOf('E') < 0 && s.IndexOf('.') < 0)
        {
            s += ".0";
        }
        return s;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        double result = ExpectedCoinRounds.ExpectedRounds(1);
        Check(1, result == 0, "one coin needs no rounds | Expected: 0, Got: " + JavaDouble(result));

        result = ExpectedCoinRounds.ExpectedRounds(0);
        Check(2, result == 0, "no coins | Expected: 0, Got: " + JavaDouble(result));

        // Two coins: play ends unless both land heads (prob 1/4), so the expected number of rounds is 1 / (3/4) = 4/3.
        result = ExpectedCoinRounds.ExpectedRounds(2);
        Check(3, Close(result, 4.0 / 3), "n=2 | Expected: " + JavaDouble(4.0 / 3) + ", Got: " + JavaDouble(result));

        // Hand-derived: E(3) = (1 + 3 * (4/3) / 8) / (7/8) = 12/7.
        result = ExpectedCoinRounds.ExpectedRounds(3);
        Check(4, Close(result, 12.0 / 7), "n=3 | Expected: " + JavaDouble(12.0 / 7) + ", Got: " + JavaDouble(result));

        try
        {
            ExpectedCoinRounds.ExpectedRounds(-1);
            Check(5, false, "n=-1 | Expected: IllegalArgumentException, Got: no exception");
        }
        catch (ArgumentException)
        {
            Check(5, true, "n=-1 raises IllegalArgumentException");
        }

        result = ExpectedCoinRounds.ExpectedRounds(1024);
        Check(6, 9.5 < result && result < 10.5,
            "n=1024 is about log2(1024)=10 | Expected: 9.5 < E < 10.5, Got: " + JavaDouble(result));

        // Cross-check the recursion against an independent Monte Carlo simulation. The generator is seeded, so this
        // is deterministic.
        JavaRandom rng = new JavaRandom(12345);
        int trials = 20000;
        long totalRounds = 0;
        for (int t = 0; t < trials; t++)
        {
            totalRounds += ExpectedCoinRounds.SimulateRounds(8, rng);
        }
        double simulated = (double)totalRounds / trials;
        double exact = ExpectedCoinRounds.ExpectedRounds(8);
        Check(7, Math.Abs(simulated - exact) < 0.05, "n=8 simulation (seeded) vs recursion | Exact: "
            + exact.ToString("F4", CultureInfo.InvariantCulture) + ", Simulated: "
            + simulated.ToString("F4", CultureInfo.InvariantCulture));

        return failures > 0 ? 1 : 0;
    }
}
