/*
 * This problem was asked by Snapchat.
 *
 * Given a list of possibly overlapping intervals, return a new list of
 * intervals where all overlapping intervals have been merged.
 *
 * The input list is not necessarily ordered in any way.
 *
 * For example, given [(1, 3), (5, 8), (4, 10), (20, 25)], you should
 * return [(1, 3), (4, 10), (20, 25)].
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_intervals_MergeIntervals;

public static class MergeIntervals
{
    /// <summary>
    /// Sort by start so any intervals that overlap become adjacent in the list. Walk through once, extending the
    /// current merged interval's end whenever the next interval starts at or before it; otherwise the current
    /// merged interval is final and a new one begins. Each interval is a {start, end} pair; the input (and the
    /// pairs in it) is not modified.
    ///
    /// Time Complexity: O(n log n), dominated by the sort
    /// Space Complexity: O(n) for the output
    /// </summary>
    public static long[][] Compute(long[][] intervals)
    {
        if (intervals.Length == 0)
        {
            return new long[0][];
        }

        // LINQ OrderBy is stable (like Java's object sort) and leaves the input untouched
        long[][] sorted = intervals.OrderBy(interval => interval[0]).ToArray();
        List<long[]> merged = new List<long[]>();
        merged.Add(new long[] { sorted[0][0], sorted[0][1] });

        for (int i = 1; i < sorted.Length; i++)
        {
            long start = sorted[i][0];
            long end = sorted[i][1];
            long[] last = merged[merged.Count - 1];
            if (start <= last[1])
            {
                last[1] = Math.Max(last[1], end);
            }
            else
            {
                merged.Add(new long[] { start, end });
            }
        }

        return merged.ToArray();
    }
}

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

    // Arrays.deepToString for long[][]
    private static string Show(long[][] jobs)
    {
        return "[" + string.Join(", ", jobs.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    // Arrays.deepEquals for long[][]
    private static bool DeepEq(long[][] a, long[][] b)
    {
        if (a.Length != b.Length)
        {
            return false;
        }
        for (int i = 0; i < a.Length; i++)
        {
            if (!a[i].SequenceEqual(b[i]))
            {
                return false;
            }
        }
        return true;
    }

    private static long[] P(long start, long end)
    {
        return new long[] { start, end };
    }

    private static long[][] A(params long[][] intervals)
    {
        return intervals;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][][] inputs = new long[][][]
        {
            A(P(1, 3), P(5, 8), P(4, 10), P(20, 25)),
            A(),
            A(P(1, 5)),
            A(P(1, 4), P(4, 5)),                    // touching endpoints merge
            A(P(1, 10), P(2, 3), P(4, 5)),           // fully nested intervals
            A(P(5, 6), P(1, 2)),                    // unordered input, no overlap
        };
        long[][][] expecteds = new long[][][]
        {
            A(P(1, 3), P(4, 10), P(20, 25)),
            A(),
            A(P(1, 5)),
            A(P(1, 5)),
            A(P(1, 10)),
            A(P(1, 2), P(5, 6)),
        };
        for (int i = 0; i < inputs.Length; i++)
        {
            long[][] result = MergeIntervals.Compute(inputs[i]);
            Check(i + 1, DeepEq(result, expecteds[i]), "intervals=" + Show(inputs[i])
                + " | Expected: " + Show(expecteds[i]) + ", Got: " + Show(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
