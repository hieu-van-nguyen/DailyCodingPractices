/*
 * This problem was asked by Amazon.
 *
 * Given an array of numbers, find the maximum sum of any contiguous
 * subarray of the array.
 *
 * For example, given the array [34, -50, 42, 14, -5, 86], the maximum sum
 * would be 137, since we would take elements 42, 14, -5, and 86.
 *
 * Given the array [-5, -1, -8, -9], the maximum sum would be 0, since we
 * would not take any elements.
 *
 * Do this in O(N) time.
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_dynamic_programming_MaximumSubarraySum;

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
        seed = unchecked(seed * 0x5DEECE66DL + 11L) & Mask;
        return unchecked((int)(seed >>> (48 - bits)));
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
            r = unchecked((int)((bound * (long)r) >> 31));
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

public static class MaximumSubarraySum
{
    /// <summary>
    /// Kadane's algorithm, with the empty subarray (sum 0) always available as a fallback per this problem's
    /// variant: at each position, either extend the best running subarray ending at the previous position, or --
    /// if that running sum has gone negative -- abandon it and start fresh from 0 rather than from the current
    /// element, since even a single-element subarray isn't required to be taken. Sums are accumulated in a long
    /// (exact for fewer than about 2^32 elements).
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static long MaxSubarraySum(int[] nums)
    {
        long best = 0;
        long current = 0;
        foreach (int num in nums)
        {
            current = Math.Max(0L, current + num);
            best = Math.Max(best, current);
        }
        return best;
    }

    /// <summary>Independent oracle: try every contiguous subarray (including the empty one).</summary>
    internal static long BruteForce(int[] nums)
    {
        long best = 0;
        for (int i = 0; i < nums.Length; i++)
        {
            long sum = 0;
            for (int j = i; j < nums.Length; j++)
            {
                sum += nums[j];
                best = Math.Max(best, sum);
            }
        }
        return best;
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

    private static string Fmt(int[] items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs = new int[][]
        {
            new[] { 34, -50, 42, 14, -5, 86 },
            new[] { -5, -1, -8, -9 },
            new int[0],
            new[] { 5 },
            new[] { -5 },
            new[] { 1, 2, 3, 4 },
        };
        long[] expecteds = { 137, 0, 0, 5, 0, 10 };

        for (int i = 0; i < inputs.Length; i++)
        {
            long result = MaximumSubarraySum.MaxSubarraySum(inputs[i]);
            Check(i + 1, result == expecteds[i], $"Input: {Fmt(inputs[i])} | Expected: {expecteds[i]}"
                    + $", Got: {result}");
        }

        JavaRandom rng = new JavaRandom(7);
        int bad = 0;
        for (int round = 0; round < 2000; round++)
        {
            int[] nums = new int[rng.NextInt(12)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(41) - 20;
            }
            if (MaximumSubarraySum.MaxSubarraySum(nums) != MaximumSubarraySum.BruteForce(nums))
            {
                bad++;
            }
        }
        Check(7, bad == 0, $"2000 seeded random arrays match the O(n^2) subarray enumeration | Mismatches: {bad}");

        int[] huge = new int[100_000];
        Array.Fill(huge, int.MaxValue);
        Check(8, MaximumSubarraySum.MaxSubarraySum(huge) == 100_000L * int.MaxValue,
                $"sums far beyond the int range are accumulated in a long | Got: {MaximumSubarraySum.MaxSubarraySum(huge)}");

        return failures > 0 ? 1 : 0;
    }
}
