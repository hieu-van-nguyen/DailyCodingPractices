/*
 * This problem was asked by Square.
 *
 * Assume you have access to a function tossBiased() which returns 0 or 1
 * with a probability that's not 50-50 (but also not 0-100 or 100-0). You
 * do not know the bias of the coin.
 *
 * Write a function to simulate an unbiased coin toss.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_random_UnbiasedFromBiasedCoin;

public static class UnbiasedFromBiasedCoin
{
    /// <summary>A biased coin: returns 1 with probability 0.7, 0 with probability 0.3.</summary>
    public static int TossBiased()
    {
        return Random.Shared.NextDouble() < 0.7 ? 1 : 0;
    }

    /// <summary>The same biased coin driven by a caller-supplied (e.g. seeded) generator.</summary>
    public static int TossBiased(JavaRandom rng)
    {
        return rng.NextDouble() < 0.7 ? 1 : 0;
    }

    /// <summary>Unbiased toss from the default biased coin.</summary>
    public static int UnbiasedToss()
    {
        return UnbiasedToss(() => TossBiased());
    }

    /// <summary>
    /// Von Neumann's trick: toss the biased coin twice. P(0,1) and P(1,0) are both p*(1-p) -- exactly equal
    /// regardless of the bias p -- so treat (0,1) as "unbiased 0" and (1,0) as "unbiased 1". A (0,0) or (1,1) pair
    /// is uninformative (it doesn't distinguish the coin's two faces), so discard it and retry.
    ///
    /// Time Complexity: O(1) expected (retry probability &lt; 1 as long as the coin isn't deterministic)
    /// Space Complexity: O(1)
    /// </summary>
    public static int UnbiasedToss(Func<int> tossBiasedFn)
    {
        while (true)
        {
            int first = tossBiasedFn();
            int second = tossBiasedFn();
            if (first == 0 && second == 1)
            {
                return 0;
            }
            if (first == 1 && second == 0)
            {
                return 1;
            }
        }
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

    private static Func<int> Sequence(params int[] values)
    {
        int[] position = { 0 };
        return () => values[position[0]++];
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Deterministic trace: (1,1) is discarded (uninformative), then (0,1) maps to 0.
        int result1 = UnbiasedFromBiasedCoin.UnbiasedToss(Sequence(1, 1, 0, 1));
        Check(1, result1 == 0, $"(1,1) discarded, then (0,1) -> 0 | Expected: 0, Got: {result1}");

        // Second deterministic trace: (0,0) discarded, then (1,0) -> 1.
        int result2 = UnbiasedFromBiasedCoin.UnbiasedToss(Sequence(0, 0, 1, 0));
        Check(2, result2 == 1, $"(0,0) discarded, then (1,0) -> 1 | Expected: 1, Got: {result2}");

        // Live-random path with the actual biased coin (seeded for determinism): only assert the hard invariants.
        JavaRandom rng = new JavaRandom(2024);
        HashSet<int> seen = new HashSet<int>();
        bool inRange = true;
        for (int i = 0; i < 2000; i++)
        {
            int v = UnbiasedFromBiasedCoin.UnbiasedToss(() => UnbiasedFromBiasedCoin.TossBiased(rng));
            inRange &= v == 0 || v == 1;
            seen.Add(v);
        }
        Check(3, inRange, "All results are 0 or 1");
        Check(4, seen.Count == 2 && seen.Contains(0) && seen.Contains(1), "Both outcomes occur over 2000 trials");

        return failures > 0 ? 1 : 0;
    }
}
