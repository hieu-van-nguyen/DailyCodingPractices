/*
 * This problem was asked by Two Sigma.
 *
 * Using a function rand7() that returns an integer from 1 to 7 (inclusive)
 * with uniform probability, implement a function rand5() that returns an
 * integer from 1 to 5 (inclusive).
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_random_Rand5FromRand7;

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

public static class Rand5FromRand7
{
    /** The given primitive: a uniform integer from 1 to 7 (inclusive). */
    public static int Rand7()
    {
        return Random.Shared.Next(1, 8);
    }

    /** Rand5(Func) on top of the built-in Rand7(). */
    public static int Rand5()
    {
        return Rand5(Rand7);
    }

    /**
     * Rejection sampling: 1..7 doesn't divide evenly into 5 equal buckets, so reject any draw above 5 and
     * retry -- the remaining 1..5 values are exactly uniform.
     *
     * Time Complexity: O(1) expected (rejection probability 2/7 per try)
     * Space Complexity: O(1)
     */
    public static int Rand5(Func<int> rand7Fn)
    {
        while (true)
        {
            int num = rand7Fn();
            if (num <= 5)
            {
                return num;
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

        // Deterministic trace: the sequence must START with a rejected value (6 or 7) so the retry branch is
        // actually exercised, not skipped.
        int result = Rand5FromRand7.Rand5(Sequence(7, 6, 3));
        Check(1, result == 3, "Deterministic sequence (7, 6 rejected, then 3) | Expected: 3, Got: " + result);

        // A sequence with no rejections at all.
        int result2 = Rand5FromRand7.Rand5(Sequence(5));
        Check(2, result2 == 5, "No rejection needed | Expected: 5, Got: " + result2);

        // Live-random path (seeded here): only assert hard invariants -- range and that every value 1-5 is
        // eventually seen -- never a distribution claim.
        JavaRandom rng = new JavaRandom(57);
        int[] seen = new int[6];
        bool inRange = true;
        for (int i = 0; i < 5000; i++)
        {
            int v = Rand5FromRand7.Rand5(() => rng.NextInt(7) + 1);
            inRange &= 1 <= v && v <= 5;
            if (v >= 1 && v <= 5)
            {
                seen[v]++;
            }
        }
        bool allSeen = true;
        for (int v = 1; v <= 5; v++)
        {
            allSeen &= seen[v] > 0;
        }
        Check(3, inRange, "All results within [1, 5]");
        Check(4, allSeen, "All values 1-5 appeared at least once");

        // Extra: the default rand7() source stays in range, and every accepted input maps to itself.
        bool defaultInRange = true;
        for (int i = 0; i < 2000; i++)
        {
            int v = Rand5FromRand7.Rand5();
            defaultInRange &= 1 <= v && v <= 5;
        }
        bool identity = true;
        for (int v = 1; v <= 5; v++)
        {
            identity &= Rand5FromRand7.Rand5(Sequence(v)) == v;
        }
        Check(5, defaultInRange && identity, "default rand7() source yields values in [1, 5]; inputs 1-5 are accepted unchanged");

        return failures > 0 ? 1 : 0;
    }
}
