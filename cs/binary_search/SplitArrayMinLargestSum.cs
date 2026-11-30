/*
 * This problem was asked by Etsy.
 *
 * Given an array of numbers N and an integer k, your task is to split N into
 * k partitions such that the maximum sum of any partition is minimized.
 * Return this sum.
 *
 * For example, given N = [5, 1, 2, 7, 3, 4] and k = 3, you should return 8,
 * since the optimal partition is [5, 1, 2], [7], [3, 4]
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_binary_search_SplitArrayMinLargestSum;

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

public static class SplitArrayMinLargestSum
{
    /// <summary>
    /// Binary search on the answer. The partitions are contiguous pieces of the array in order (as in the prompt's
    /// example) and every piece is non-empty. For a candidate limit L, a greedy scan can tell whether the array
    /// fits into at most k pieces each summing to at most L: start a new piece only when the next number would
    /// push the current one past L. Feasibility only improves as L grows, so binary search the smallest feasible L
    /// between max(nums) (a piece must hold the biggest number) and sum(nums) (one piece holds everything). Using
    /// exactly k pieces is always possible whenever at most k are needed and k &lt;= nums.Length, because a piece can
    /// be split without raising the maximum.
    ///
    /// Numbers must be non-negative integers; k must satisfy 1 &lt;= k &lt;= nums.Length. Otherwise
    /// ArgumentException is thrown. Sums are computed as longs.
    ///
    /// Time Complexity: O(n log(sum))
    /// Space Complexity: O(1)
    /// </summary>
    public static long MinLargestPartitionSum(int[] nums, int k)
    {
        if (k < 1 || k > nums.Length)
        {
            throw new ArgumentException("k must be between 1 and the length of the array");
        }
        foreach (int x in nums)
        {
            if (x < 0)
            {
                throw new ArgumentException("numbers must be non-negative");
            }
        }

        long low = 0;
        long high = 0;
        foreach (int x in nums)
        {
            low = Math.Max(low, x);
            high += x;
        }
        while (low < high)
        {
            long mid = low + (high - low) / 2;
            if (PiecesNeeded(nums, mid) <= k)
            {
                high = mid;
            }
            else
            {
                low = mid + 1;
            }
        }
        return low;
    }

    private static int PiecesNeeded(int[] nums, long limit)
    {
        int pieces = 1;
        long current = 0;
        foreach (int x in nums)
        {
            if (current + x > limit)
            {
                pieces++;
                current = x;
            }
            else
            {
                current += x;
            }
        }
        return pieces;
    }

    /// <summary>Independent oracle: best[j][i] = smallest possible maximum when the first i numbers form j pieces.</summary>
    public static long MinLargestPartitionSumDp(int[] nums, int k)
    {
        int n = nums.Length;
        long[] prefix = new long[n + 1];
        for (int i = 0; i < n; i++)
        {
            prefix[i + 1] = prefix[i] + nums[i];
        }

        long infinity = long.MaxValue;
        long[][] best = new long[k + 1][];
        for (int j = 0; j <= k; j++)
        {
            best[j] = new long[n + 1];
            Array.Fill(best[j], infinity);
        }
        best[0][0] = 0;
        for (int j = 1; j <= k; j++)
        {
            for (int i = j; i <= n; i++)
            {
                for (int cut = j - 1; cut < i; cut++)
                {
                    if (best[j - 1][cut] == infinity)
                    {
                        continue;
                    }
                    best[j][i] = Math.Min(best[j][i], Math.Max(best[j - 1][cut], prefix[i] - prefix[cut]));
                }
            }
        }
        return best[k][n];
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

    /// <summary>Arrays.toString(int[]).</summary>
    private static string Fmt(int[] xs)
    {
        List<string> parts = new List<string>();
        foreach (int x in xs)
        {
            parts.Add(x.ToString(CultureInfo.InvariantCulture));
        }
        return "[" + string.Join(", ", parts) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 5, 1, 2, 7, 3, 4 },
            new int[] { 7, 2, 5, 10, 8 },
            new int[] { 1, 2, 3, 4, 5 },            // k = 1: one piece, the total
            new int[] { 1, 2, 3, 4, 5 },            // k = 5: one number per piece, the maximum
            new int[] { 1 },
            new int[] { 0, 0, 0 },
            new int[] { 10, 10, 10, 10 },
            new int[] { 1, 4, 4 },
            new int[] { 2, 3, 1, 2, 4, 3 },
        };
        int[] ks = { 3, 2, 1, 5, 1, 2, 2, 3, 3 };
        long[] expecteds = { 8, 18, 15, 5, 1, 0, 20, 4, 6 };

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            long result = SplitArrayMinLargestSum.MinLargestPartitionSum(inputs[i], ks[i]);
            Check(number, result == expecteds[i], "N=" + Fmt(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        JavaRandom rng = new JavaRandom(63);
        List<string> bad = new List<string>();
        for (int round = 0; round < 400; round++)
        {
            int[] nums = new int[1 + rng.NextInt(9)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(16);
            }
            int k = 1 + rng.NextInt(nums.Length);
            if (SplitArrayMinLargestSum.MinLargestPartitionSum(nums, k) != SplitArrayMinLargestSum.MinLargestPartitionSumDp(nums, k))
            {
                bad.Add(Fmt(nums) + ", k=" + k);
            }
        }
        Check(number, bad.Count == 0, "400 seeded random cases match the O(n^2 k) DP | Bad: [" + string.Join(", ", bad) + "]");

        int[][] badNums =
        {
            new int[] { 1, 2 },
            new int[] { 1, 2 },
            new int[] { 1, -2, 3 },
        };
        int[] badKs = { 0, 3, 2 };
        for (int i = 0; i < badNums.Length; i++)
        {
            number++;
            bool threw = false;
            try
            {
                SplitArrayMinLargestSum.MinLargestPartitionSum(badNums[i], badKs[i]);
            }
            catch (ArgumentException)
            {
                threw = true;
            }
            Check(number, threw, "N=" + Fmt(badNums[i]) + ", k=" + badKs[i]
                    + " raises ArgumentException");
        }

        return failures > 0 ? 1 : 0;
    }
}
