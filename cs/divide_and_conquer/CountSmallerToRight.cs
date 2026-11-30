/*
 * This problem was asked by Google.
 *
 * Given an array of integers, return a new array where each element in the
 * new array is the number of smaller elements to the right of that element
 * in the original input array.
 *
 * For example, given the array [3, 4, 9, 6, 1], return [1, 1, 2, 1, 0],
 * since:
 *
 * - There is 1 smaller element to the right of 3
 * - There is 1 smaller element to the right of 4
 * - There are 2 smaller elements to the right of 9
 * - There is 1 smaller element to the right of 6
 * - There are no smaller elements to the right of 1
 *
 * (Same merge-sort counting idea as CountInversions.cs, but attributing
 * the count to each element instead of summing it.)
 */

#nullable enable

using System;
using System.Globalization;
using System.Linq;

namespace Dcp_divide_and_conquer_CountSmallerToRight;

/// <summary>Exact port of java.util.Random's 48-bit LCG (only the methods used here).</summary>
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

public static class CountSmallerToRight
{
    /// <summary>
    /// Merge sort over indices, ordered by value. While merging a sorted left half with a sorted right half, every
    /// right element taken before a given left element is strictly smaller than it (ties take the left element
    /// first, so equal values are not counted) and sits to its right in the original array, so that left element's
    /// count grows by the number of right elements already taken. The input array is not modified.
    /// <para>Time Complexity: O(n log n)</para>
    /// <para>Space Complexity: O(n)</para>
    /// </summary>
    public static int[] CountSmaller(int[] nums)
    {
        int n = nums.Length;
        int[] counts = new int[n];
        int[] order = new int[n];
        for (int i = 0; i < n; i++)
        {
            order[i] = i;
        }
        Sort(nums, counts, order, 0, n);
        return counts;
    }

    private static void Sort(int[] nums, int[] counts, int[] order, int lo, int hi)
    {
        if (hi - lo <= 1)
        {
            return;
        }
        int mid = (lo + hi) >>> 1;
        Sort(nums, counts, order, lo, mid);
        Sort(nums, counts, order, mid, hi);

        int[] left = order[lo..mid];
        int[] right = order[mid..hi];
        int i = 0;
        int j = 0;
        for (int k = lo; k < hi; k++)
        {
            if (j == right.Length || (i < left.Length && nums[left[i]] <= nums[right[j]]))
            {
                counts[left[i]] += j;
                order[k] = left[i];
                i++;
            }
            else
            {
                order[k] = right[j];
                j++;
            }
        }
    }

    /// <summary>Independent O(n^2) oracle used only to cross-check small inputs.</summary>
    public static int[] CountSmallerByBruteForce(int[] nums)
    {
        int[] result = new int[nums.Length];
        for (int i = 0; i < nums.Length; i++)
        {
            for (int j = i + 1; j < nums.Length; j++)
            {
                if (nums[j] < nums[i])
                {
                    result[i]++;
                }
            }
        }
        return result;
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

    private static string Fmt(int[] values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new[] { 3, 4, 9, 6, 1 },
            new int[0],
            new[] { 5 },
            new[] { 5, 4, 3, 2, 1 },    // strictly decreasing
            new[] { 1, 2, 3, 4 },       // strictly increasing
            new[] { 2, 2, 2 },          // equal values are not "smaller"
            new[] { 2, 0, 1 },
            new[] { -1, -1 },
        };
        int[][] expecteds =
        {
            new[] { 1, 1, 2, 1, 0 }, new int[0], new[] { 0 }, new[] { 4, 3, 2, 1, 0 }, new[] { 0, 0, 0, 0 },
            new[] { 0, 0, 0 }, new[] { 2, 0, 0 }, new[] { 0, 0 },
        };

        int number = 0;
        for (int idx = 0; idx < inputs.Length; idx++)
        {
            number++;
            int[] snapshot = (int[])inputs[idx].Clone();
            int[] result = CountSmallerToRight.CountSmaller(inputs[idx]);
            bool ok = result.SequenceEqual(expecteds[idx]) && inputs[idx].SequenceEqual(snapshot);
            Check(number, ok, $"nums={Fmt(inputs[idx])} | Expected: {Fmt(expecteds[idx])}, Got: {Fmt(result)}");
        }

        number++;
        JavaRandom rng = new JavaRandom(2026);
        int mismatches = 0;
        for (int round = 0; round < 300; round++)
        {
            int[] nums = new int[rng.NextInt(13)];
            for (int idx = 0; idx < nums.Length; idx++)
            {
                nums[idx] = rng.NextInt(11) - 5;
            }
            if (!CountSmallerToRight.CountSmaller(nums).SequenceEqual(CountSmallerToRight.CountSmallerByBruteForce(nums)))
            {
                mismatches++;
            }
        }
        Check(number, mismatches == 0, $"300 seeded random arrays (with duplicates) match the O(n^2) oracle | Mismatches: {mismatches}");

        return failures > 0 ? 1 : 0;
    }
}
