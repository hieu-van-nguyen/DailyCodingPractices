/*
 * This problem was asked by Two Sigma.
 *
 * Using a function rand5() that returns an integer from 1 to 5 (inclusive)
 * with uniform probability, implement a function rand7() that returns an
 * integer from 1 to 7 (inclusive).
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_random_Rand7FromRand5;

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

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }
}

public static class Rand7FromRand5
{
    /** The given primitive: a uniform integer from 1 to 5 (inclusive). */
    public static int Rand5()
    {
        return Random.Shared.Next(1, 6);
    }

    /** Rand7(Func) on top of the built-in Rand5(). */
    public static int Rand7()
    {
        return Rand7(Rand5);
    }

    /**
     * Combine two independent rand5() calls into a uniformly random integer in [1, 25]:
     * (rand5() - 1) * 5 + rand5() covers 1..25 with each value equally likely. Reject values above 21 (the
     * largest multiple of 7 that fits in the range) and resample, so the remaining 1..21 values map onto 1..7
     * with exactly uniform probability -- no bias, just an unbounded (but geometrically fast-terminating)
     * number of retries.
     *
     * Time Complexity: O(1) expected (rejection probability 4/25 per try)
     * Space Complexity: O(1)
     */
    public static int Rand7(Func<int> rand5Fn)
    {
        while (true)
        {
            int num = (rand5Fn() - 1) * 5 + rand5Fn();
            if (num <= 21)
            {
                return (num - 1) % 7 + 1;
            }
        }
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

    /// <summary>A supplier replaying the given values in order (InvalidOperationException once they run out).</summary>
    private static Func<int> Sequence(params int[] values)
    {
        int position = 0;
        return () =>
        {
            if (position >= values.Length)
            {
                throw new InvalidOperationException("no more values");
            }
            return values[position++];
        };
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int trials = 10000;
        JavaRandom rng = new JavaRandom(75);
        bool inRange = true;
        bool[] seen = new bool[8];
        for (int i = 0; i < trials; i++)
        {
            int v = Rand7FromRand5.Rand7(() => rng.NextInt(5) + 1);
            inRange &= 1 <= v && v <= 7;
            if (v >= 1 && v <= 7)
            {
                seen[v] = true;
            }
        }
        bool allSeen = true;
        for (int v = 1; v <= 7; v++)
        {
            allSeen &= seen[v];
        }
        Check(1, inRange, "All " + trials + " results within [1, 7]");
        Check(2, allSeen, "All values 1-7 appeared at least once");

        // Deterministic check: feed a fixed cycle of rand5() outputs and confirm the mapping/rejection logic
        // behaves as designed. The first pair produces a value above the rejection threshold, forcing a retry;
        // the second pair is then the one actually mapped to a result.
        int result = Rand7FromRand5.Rand7(Sequence(5, 5,    // (5-1)*5+5 = 25 -> rejected (>21), retry
                5, 1));                                      // (5-1)*5+1 = 21 -> maps to (21-1)%7+1 = 7
        Check(3, result == 7, "Deterministic sequence | Expected: 7, Got: " + result);

        // Extra: exhaustively enumerate all 25 equally likely pairs; the 21 accepted ones must hit each of
        // 1..7 exactly three times (exact uniformity), and the 4 others are rejected.
        int[] hits = new int[8];
        int rejected = 0;
        for (int a = 1; a <= 5; a++)
        {
            for (int b = 1; b <= 5; b++)
            {
                int num = (a - 1) * 5 + b;
                if (num <= 21)
                {
                    hits[Rand7FromRand5.Rand7(Sequence(a, b))]++;
                }
                else
                {
                    rejected++;
                }
            }
        }
        bool uniform = rejected == 4;
        for (int v = 1; v <= 7; v++)
        {
            uniform &= hits[v] == 3;
        }
        Check(4, uniform, "enumerating all 25 pairs: 21 accepted, each of 1-7 exactly 3 times, 4 rejected");

        bool defaultInRange = true;
        for (int i = 0; i < 2000; i++)
        {
            int v = Rand7FromRand5.Rand7();
            defaultInRange &= 1 <= v && v <= 7;
        }
        Check(5, defaultInRange, "default rand5() source yields values in [1, 7]");

        return failures > 0 ? 1 : 0;
    }
}
