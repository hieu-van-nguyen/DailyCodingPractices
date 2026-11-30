/*
 * Good morning! Here's your coding interview problem for today.
 *
 * Given a list, sort it using this method: reverse(lst, i, j), which
 * reverses lst from i to j
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_PancakeSort;

public static class PancakeSort
{
    /// <summary>The reversal primitive, as a pluggable operation so callers can count or inspect the calls.</summary>
    public delegate void Reverser(int[] lst, int i, int j);

    /// <summary>
    /// The one allowed primitive: reverses lst[i..j] (inclusive) in place.
    /// </summary>
    public static void Reverse(int[] lst, int i, int j)
    {
        while (i < j)
        {
            int tmp = lst[i];
            lst[i] = lst[j];
            lst[j] = tmp;
            i++;
            j--;
        }
    }

    /// <summary>Sorts using the default Reverse primitive; see SortWithReverse(int[], Reverser).</summary>
    public static int[] SortWithReverse(int[] lst)
    {
        return SortWithReverse(lst, Reverse);
    }

    /// <summary>
    /// Selection sort driven only by reversals (pancake sorting). For each position end from the back of the
    /// array down to 1: find the index of the largest element in lst[0..end], reverse lst[0..index] to bring it to the
    /// front, then reverse lst[0..end] to drop it into its final place at end. All mutation goes through
    /// reverseFn, so a caller can count or inspect the operations. If the maximum is already in place no
    /// reversals are made for that position.
    ///
    /// Mutates lst in place and returns it. Uses at most 2(n - 1) reversals.
    ///
    /// Time Complexity: O(n^2)
    /// Space Complexity: O(1)
    /// </summary>
    public static int[] SortWithReverse(int[] lst, Reverser reverseFn)
    {
        for (int end = lst.Length - 1; end > 0; end--)
        {
            int maxIndex = 0;
            for (int k = 1; k <= end; k++)
            {
                if (lst[k] > lst[maxIndex])
                {
                    maxIndex = k;
                }
            }
            if (maxIndex == end)
            {
                continue;
            }
            if (maxIndex != 0)
            {
                reverseFn(lst, 0, maxIndex);
            }
            reverseFn(lst, 0, end);
        }
        return lst;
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

    private static string Fmt(int[] a)
    {
        return "[" + string.Join(", ", a) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] testCases =
        {
            new int[] { 3, 1, 2 },
            new int[] { 5, 4, 3, 2, 1 },
            new int[] { 1, 2, 3, 4, 5 },
            new int[] { },
            new int[] { 7 },
            new int[] { 2, 2, 1, 1 },
            new int[] { 9, -3, 5, 0, -3, 12 },
            new int[] { 4, 3, 5, 1, 2 },
        };

        int number = 0;
        foreach (int[] lst in testCases)
        {
            number++;
            int[] original = (int[])lst.Clone();
            int[] sortedCopy = (int[])lst.Clone();
            Array.Sort(sortedCopy);
            int[] result = PancakeSort.SortWithReverse(lst);
            bool sameOk = object.ReferenceEquals(result, lst) && result.SequenceEqual(sortedCopy);
            Check(number, sameOk, Fmt(original) + " | Expected: " + Fmt(sortedCopy) + ", Got: " + Fmt(result));
        }

        // Every mutation must route through Reverse(): a spy that records the
        // calls and applies them to a shadow array must reproduce the result.
        number++;
        List<int[]> calls = new List<int[]>();
        PancakeSort.Reverser spy = (arr, lo, hi) =>
        {
            calls.Add(new int[] { lo, hi });
            PancakeSort.Reverse(arr, lo, hi);
        };

        int[] data = { 4, 3, 5, 1, 2 };
        PancakeSort.SortWithReverse(data, spy);
        int[] replay = { 4, 3, 5, 1, 2 };
        foreach (int[] call in calls)
        {
            PancakeSort.Reverse(replay, call[0], call[1]);
        }
        bool replayOk = replay.SequenceEqual(data) && data.SequenceEqual(new int[] { 1, 2, 3, 4, 5 })
            && calls.Count > 0 && calls.Count <= 2 * (data.Length - 1);
        Check(number, replayOk, "replaying only the recorded reverse() calls reproduces the sort (" + calls.Count
            + " calls, limit 2(n-1)=" + (2 * (data.Length - 1)) + ")");

        number++;
        calls.Clear();
        PancakeSort.SortWithReverse(new int[] { 1, 2, 3 }, spy);
        Check(number, calls.Count == 0, "already-sorted input makes no reversals | Got: " + calls.Count + " calls");

        return failures > 0 ? 1 : 0;
    }
}
