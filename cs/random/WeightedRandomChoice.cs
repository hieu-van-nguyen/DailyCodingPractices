/*
 * This problem was asked by Triplebyte.
 *
 * You are given n numbers as well as n probabilities that sum up to 1.
 * Write a function to generate one of the numbers with its corresponding
 * probability.
 *
 * For example, given the numbers [1, 2, 3, 4] and probabilities
 * [0.1, 0.5, 0.2, 0.2], your function should return 1 10% of the time, 2
 * 50% of the time, and 3 and 4 20% of the time.
 *
 * You can generate random numbers between 0 and 1 uniformly
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_random_WeightedRandomChoice;

public static class WeightedRandomChoice
{
    /// <summary>Builds a chooser driven by System.Random (Java: Math.random()).</summary>
    public static Func<T> MakeWeightedChooser<T>(IList<T> numbers, double[] probabilities)
    {
        return MakeWeightedChooser(numbers, probabilities, () => Random.Shared.NextDouble());
    }

    /// <summary>
    /// Builds the cumulative distribution once, so each draw is a binary search: with probabilities
    /// [0.1, 0.5, 0.2, 0.2] the cumulative sums are [0.1, 0.6, 0.8, 1.0], and a uniform draw u in [0, 1) belongs to
    /// the first bucket whose cumulative sum is greater than u.
    ///
    /// Boundary rule: an upper-bound search (Python's bisect_right) means a draw landing exactly on a cumulative
    /// value belongs to the NEXT bucket, so each bucket is the half-open interval [previous_sum, sum). That matches
    /// the uniform generator's own [0, 1) range and gives every bucket exactly its probability. The final index is
    /// clamped in case floating-point error leaves the last cumulative sum a hair below 1.0.
    ///
    /// uniform is injectable so tests can supply exact draws.
    ///
    /// Throws ArgumentException if the lengths differ (or are empty), a probability is negative,
    /// or the probabilities don't sum to 1 (within 1e-9).
    ///
    /// Time Complexity: O(n) to build, O(log n) per draw
    /// Space Complexity: O(n)
    /// </summary>
    public static Func<T> MakeWeightedChooser<T>(IList<T> numbers, double[] probabilities, Func<double> uniform)
    {
        if (numbers.Count != probabilities.Length || numbers.Count == 0)
        {
            throw new ArgumentException("numbers and probabilities must be non-empty and the same length");
        }
        double total = 0.0;
        foreach (double p in probabilities)
        {
            if (p < 0)
            {
                throw new ArgumentException("probabilities must be non-negative");
            }
            total += p;
        }
        if (Math.Abs(total - 1.0) > 1e-9)
        {
            throw new ArgumentException("probabilities must sum to 1");
        }

        double[] cumulative = new double[probabilities.Length];
        double running = 0.0;
        for (int i = 0; i < probabilities.Length; i++)
        {
            running += probabilities[i];
            cumulative[i] = running;
        }
        List<T> values = new List<T>(numbers);
        int last = values.Count - 1;

        return () =>
        {
            double u = uniform();
            int lo = 0;
            int hi = cumulative.Length;
            while (lo < hi)
            {                       // first index whose cumulative sum is greater than u
                int mid = (lo + hi) >>> 1;
                if (cumulative[mid] > u)
                {
                    hi = mid;
                }
                else
                {
                    lo = mid + 1;
                }
            }
            return values[Math.Min(lo, last)];
        };
    }
}

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return unchecked((int)(seed >>> (48 - bits)));
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static Func<double> Draws(params double[] values)
    {
        int[] position = { 0 };
        return () => values[position[0]++];
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<int> numbers = new List<int> { 1, 2, 3, 4 };
        double[] probabilities = { 0.1, 0.5, 0.2, 0.2 };

        // Exact bucket edges: [0, .1)->1, [.1, .6)->2, [.6, .8)->3, [.8, 1)->4.
        double[] edgeDraws = { 0.0, 0.05, 0.0999, 0.1, 0.3, 0.5999, 0.6, 0.7, 0.8, 0.95, 0.999999 };
        int[] expected = { 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4 };
        Func<int> choose = WeightedRandomChoice.MakeWeightedChooser(numbers, probabilities, Draws(edgeDraws));
        int[] got = new int[edgeDraws.Length];
        for (int i = 0; i < got.Length; i++)
        {
            got[i] = choose();
        }
        Check(1, got.SequenceEqual(expected), "bucket edges incl. exact 0.1 -> 2 | Expected: " + Fmt(expected)
            + ", Got: " + Fmt(got));

        // Floating point: 0.1 + 0.2 + 0.7 may sum to slightly off 1.0; a draw just under 1 must still land in the
        // last bucket, not overflow.
        Func<string> sloppy = WeightedRandomChoice.MakeWeightedChooser(new List<string> { "a", "b", "c" },
            new double[] { 0.1, 0.2, 0.7 }, () => 0.9999999999999999);
        Check(2, "c" == sloppy(), "draw just below 1.0 resolves to the last bucket");

        Func<string> single = WeightedRandomChoice.MakeWeightedChooser(new List<string> { "only" },
            new double[] { 1.0 }, () => 0.5);
        Check(3, "only" == single(), "single outcome");

        Func<string> zeroWeight = WeightedRandomChoice.MakeWeightedChooser(new List<string> { "x", "y", "z" },
            new double[] { 0.5, 0.0, 0.5 }, Draws(0.0, 0.49, 0.5, 0.99));
        string[] zeroGot = new string[4];
        for (int j = 0; j < zeroGot.Length; j++)
        {
            zeroGot[j] = zeroWeight();
        }
        Check(4, zeroGot.SequenceEqual(new string[] { "x", "x", "z", "z" }),
            "zero-probability outcome is never chosen | Got: " + Fmt(zeroGot));

        string[] badNames = { "lengths differ", "does not sum to 1", "negative probability", "empty" };
        Action[] badCalls =
        {
            () => WeightedRandomChoice.MakeWeightedChooser(new List<int> { 1, 2 }, new double[] { 1.0 }),
            () => WeightedRandomChoice.MakeWeightedChooser(new List<int> { 1, 2 }, new double[] { 0.5, 0.6 }),
            () => WeightedRandomChoice.MakeWeightedChooser(new List<int> { 1, 2 }, new double[] { 1.5, -0.5 }),
            () => WeightedRandomChoice.MakeWeightedChooser(new List<int>(), new double[0]),
        };
        int number = 4;
        for (int k = 0; k < badCalls.Length; k++)
        {
            number++;
            bool threw = false;
            try
            {
                badCalls[k]();
            }
            catch (ArgumentException)
            {
                threw = true;
            }
            Check(number, threw, badNames[k] + " raises ArgumentException");
        }

        // Live-random sanity with a seeded generator: only hard invariants (every result is one of the numbers,
        // and all four appear) -- no frequency assertions.
        number++;
        JavaRandom rng = new JavaRandom(99);
        Func<int> live = WeightedRandomChoice.MakeWeightedChooser(numbers, probabilities, rng.NextDouble);
        HashSet<int> results = new HashSet<int>();
        for (int m = 0; m < 2000; m++)
        {
            results.Add(live());
        }
        Check(number, results.SetEquals(new HashSet<int>(numbers)),
            "seeded live draws only produce the given numbers, all of them appear");

        return failures > 0 ? 1 : 0;
    }
}
