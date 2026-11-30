/*
 * This problem was asked by WhatsApp.
 *
 * Given an array of integers out of order, determine the bounds of the
 * smallest window that must be sorted in order for the entire array to be
 * sorted.
 *
 * For example, given [3, 7, 5, 6, 9], you should return (1, 3)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_SmallestWindowToSort;

public static class SmallestWindowToSort
{
    /// <summary>
    /// Two scans decide the window's edges.
    /// <para>- Scanning left to right with a running maximum, any element smaller than the maximum before it is out
    /// of place; the LAST such index is the window's right edge (everything after it is already at least as
    /// large as everything before it).</para>
    /// <para>- Scanning right to left with a running minimum, any element larger than the minimum after it is out of
    /// place; the LAST such index found (the leftmost) is the window's left edge.</para>
    /// Sorting exactly that window, and nothing smaller, sorts the whole array.
    /// <para>Returns <c>{start, end}</c> as inclusive indices, or <c>null</c> if the array is already sorted (no
    /// window needed). The input array is not modified.</para>
    /// <para>Time Complexity: O(n)</para>
    /// <para>Space Complexity: O(1)</para>
    /// </summary>
    /// <remarks>Java's <c>smallestWindowToSort</c> is named <c>Compute</c> here (a member may not share its type's name).</remarks>
    public static int[]? Compute(int[] nums)
    {
        int n = nums.Length;
        int start = -1;
        int end = -1;

        long runningMax = long.MinValue;
        for (int i = 0; i < n; i++)
        {
            if (nums[i] < runningMax)
            {
                end = i;
            }
            else
            {
                runningMax = nums[i];
            }
        }

        long runningMin = long.MaxValue;
        for (int i = n - 1; i >= 0; i--)
        {
            if (nums[i] > runningMin)
            {
                start = i;
            }
            else
            {
                runningMin = nums[i];
            }
        }

        if (end == -1)
        {
            return null;
        }
        return new int[] {start, end};
    }

    /// <summary>
    /// Independent oracle: the shortest slice that, once sorted, makes the whole array sorted. Returns
    /// <c>{start, end}</c> (inclusive) or <c>null</c> if the array is already sorted.
    /// </summary>
    public static int[]? SmallestWindowBruteForce(int[] nums)
    {
        int[] target = (int[])nums.Clone();
        Array.Sort(target);
        if (nums.SequenceEqual(target))
        {
            return null;
        }
        int n = nums.Length;
        for (int length = 1; length <= n; length++)
        {
            for (int start = 0; start + length <= n; start++)
            {
                int[] candidate = (int[])nums.Clone();
                Array.Sort(candidate, start, length);
                if (candidate.SequenceEqual(target))
                {
                    return new int[] {start, start + length - 1};
                }
            }
        }
        return null;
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

    private static string Fmt<T>(IEnumerable<T>? xs)
    {
        return xs == null ? "null" : "[" + string.Join(", ", xs) + "]";
    }

    private static bool ArrEq(int[]? a, int[]? b)
    {
        if (a == null || b == null)
        {
            return a == null && b == null;
        }
        return a.SequenceEqual(b);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] {3, 7, 5, 6, 9},
            new int[] {1, 2, 3, 4},
            new int[0],
            new int[] {5},
            new int[] {4, 3, 2, 1},
            new int[] {2, 1},
            new int[] {1, 3, 2, 4},
            new int[] {1, 2, 2, 1},                // duplicates: the equal 2s still have to move
            new int[] {1, 2, 5, 3, 4, 6},
            new int[] {10, 1, 2, 3},
            new int[] {1, 2, 3, 0},
            new int[] {2, 2, 2, 2},
        };
        int[]?[] expecteds =
        {
            new int[] {1, 3}, null, null, null, new int[] {0, 3}, new int[] {0, 1}, new int[] {1, 2},
            new int[] {1, 3}, new int[] {2, 4}, new int[] {0, 3}, new int[] {0, 3}, null,
        };

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            int[] snapshot = (int[])inputs[i].Clone();
            int[]? result = SmallestWindowToSort.Compute(inputs[i]);
            bool ok = ArrEq(result, expecteds[i]) && ArrEq(inputs[i], snapshot);
            Check(number, ok, $"nums={Fmt(inputs[i])} | Expected: {Fmt(expecteds[i])}, Got: {Fmt(result)}");
        }

        number++;
        JavaRandom rng = new JavaRandom(76);
        int bad = 0;
        for (int round = 0; round < 600; round++)
        {
            int[] nums = new int[rng.NextInt(10)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(7);
            }
            if (!ArrEq(SmallestWindowToSort.Compute(nums), SmallestWindowToSort.SmallestWindowBruteForce(nums)))
            {
                bad++;
            }
        }
        Check(number, bad == 0,
                $"600 seeded random arrays (with duplicates) match the shortest-window brute force | Bad: {bad}");

        return failures > 0 ? 1 : 0;
    }
}
