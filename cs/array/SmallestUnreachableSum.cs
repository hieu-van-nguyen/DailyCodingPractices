/*
 * This problem was asked by Amazon.
 *
 * Given a sorted array, find the smallest positive integer that is not the
 * sum of a subset of the array.
 *
 * For example, for the input [1, 2, 3, 10], you should return 7.
 *
 * Do this in O(N) time
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_SmallestUnreachableSum;

public static class SmallestUnreachableSum
{
    /// <summary>
    /// Keep <c>reach</c> = the smallest positive integer not yet buildable, i.e. every sum 1..reach-1 can be
    /// formed from the elements seen so far. The next element x (sorted, so no later one is smaller) either
    /// extends that range or doesn't:
    /// <para>- x &lt;= reach: x together with the sums 1..reach-1 reaches every value up to reach - 1 + x, so
    /// reach grows by x;</para>
    /// <para>- x &gt; reach: nothing at all can form <c>reach</c> (every remaining element is larger), so the
    /// answer is reach.</para>
    /// Starting from reach = 1, the final value is the answer. The result is a <c>long</c> (the sum of the
    /// elements can exceed the int range).
    /// <para>The array must be sorted ascending and contain no negative numbers (zeros are harmless and ignored);
    /// otherwise <see cref="ArgumentException"/> is thrown.</para>
    /// <para>Time Complexity: O(n)</para>
    /// <para>Space Complexity: O(1)</para>
    /// </summary>
    /// <remarks>Java's <c>smallestUnreachableSum</c> is named <c>Compute</c> here (a member may not share its type's name).</remarks>
    public static long Compute(int[] sortedNums)
    {
        int previous = 0;
        foreach (int x in sortedNums)
        {
            if (x < 0 || x < previous)
            {
                throw new ArgumentException("array must be sorted ascending and non-negative");
            }
            previous = x;
        }

        long reach = 1;
        foreach (int x in sortedNums)
        {
            if (x > reach)
            {
                break;
            }
            reach += x;
        }
        return reach;
    }

    /// <summary>Independent oracle: build every subset sum, then find the first missing positive integer.</summary>
    public static long SmallestUnreachableSumBruteForce(int[] nums)
    {
        HashSet<long> sums = new HashSet<long>();
        sums.Add(0L);
        foreach (int x in nums)
        {
            HashSet<long> shifted = new HashSet<long>();
            foreach (long s in sums)
            {
                shifted.Add(s + x);
            }
            sums.UnionWith(shifted);
        }
        long candidate = 1;
        while (sums.Contains(candidate))
        {
            candidate++;
        }
        return candidate;
    }
}

/// <summary>Exact port of java.util.Random's 48-bit LCG (only what these tests need).</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] {1, 2, 3, 10},
            new int[0],
            new int[] {1},
            new int[] {2},                      // 1 can't be formed
            new int[] {1, 1, 1, 1},
            new int[] {1, 2, 4, 8},
            new int[] {1, 2, 5, 10, 20, 40},
            new int[] {1, 3, 6, 10, 11, 15},
            new int[] {0, 0, 1, 2},
            new int[] {1, 1, 3, 4},
        };
        long[] expecteds = {7, 1, 2, 1, 5, 16, 4, 2, 4, 10};

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            long result = SmallestUnreachableSum.Compute(inputs[i]);
            Check(number, result == expecteds[i], $"nums={Fmt(inputs[i])} | Expected: {expecteds[i]}, Got: {result}");
        }

        number++;
        JavaRandom rng = new JavaRandom(44);
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            int[] nums = new int[rng.NextInt(10)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(13);
            }
            Array.Sort(nums);
            if (SmallestUnreachableSum.Compute(nums) != SmallestUnreachableSum.SmallestUnreachableSumBruteForce(nums))
            {
                bad++;
            }
        }
        Check(number, bad == 0, $"500 seeded random sorted arrays match the subset-sum oracle | Bad: {bad}");

        int[][] badInputs =
        {
            new int[] {3, 1, 2},
            new int[] {-1, 2},
        };
        foreach (int[] badInput in badInputs)
        {
            number++;
            try
            {
                SmallestUnreachableSum.Compute(badInput);
                Check(number, false, $"{Fmt(badInput)} | Expected: IllegalArgumentException");
            }
            catch (ArgumentException)
            {
                Check(number, true, $"invalid input {Fmt(badInput)} raises IllegalArgumentException");
            }
        }

        return failures > 0 ? 1 : 0;
    }
}
