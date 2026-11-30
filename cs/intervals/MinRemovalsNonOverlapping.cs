/*
 * This problem was asked by Stripe.
 *
 * Given a collection of intervals, find the minimum number of intervals you
 * need to remove to make the rest of the intervals non-overlapping.
 *
 * Intervals can "touch", such as [0, 1] and [1, 2], but they won't be
 * considered overlapping.
 *
 * For example, given the intervals (7, 9), (2, 4), (5, 8), return 1 as the
 * last interval can be removed and the first two won't overlap.
 *
 * The intervals are not necessarily sorted in any order.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_intervals_MinRemovalsNonOverlapping;

/// <summary>
/// Java's java.util.Random 48-bit LCG, so seeds reproduce Java's streams exactly.
/// </summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Addend = 0xBL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ Multiplier) & Mask;
    }

    public int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + Addend) & Mask;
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
            while (true)
            {
                r = u % bound;
                if (unchecked(u - r + m) >= 0)
                {
                    break;
                }
                u = Next(31);
            }
        }
        return r;
    }
}

public static class MinRemovalsNonOverlapping
{
    /// <summary>
    /// Classic activity selection. Keeping the maximum number of mutually compatible intervals is the same as
    /// removing the minimum, so sort by END time and greedily keep every interval that starts at or after the end
    /// of the last one kept. Finishing earliest leaves the most room for what follows. An interval starting
    /// exactly where the last one ended just touches it and is kept. Answer = total - kept.
    ///
    /// Each interval is a {start, end} pair. The input is not modified. Duplicates count as overlapping each
    /// other.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n) for the sorted copy
    /// </summary>
    public static int MinRemovals(long[][] intervals)
    {
        long[][] sorted = intervals.OrderBy(iv => iv[1]).ToArray();
        int kept = 0;
        long lastEnd = long.MinValue;
        foreach (long[] interval in sorted)
        {
            if (interval[0] >= lastEnd)
            {
                kept++;
                lastEnd = interval[1];
            }
        }
        return intervals.Length - kept;
    }

    /// <summary>Independent oracle: find the largest subset (by bitmask) with no overlapping pair.</summary>
    public static int MinRemovalsBruteForce(long[][] intervals)
    {
        int n = intervals.Length;
        int bestKept = 0;
        for (int mask = 0; mask < (1 << n); mask++)
        {
            List<long[]> chosen = new List<long[]>();
            for (int i = 0; i < n; i++)
            {
                if (((mask >> i) & 1) != 0)
                {
                    chosen.Add(intervals[i]);
                }
            }
            bool disjoint = true;
            for (int i = 0; i < chosen.Count && disjoint; i++)
            {
                for (int j = i + 1; j < chosen.Count; j++)
                {
                    long[] a = chosen[i];
                    long[] b = chosen[j];
                    if (!(a[1] <= b[0] || b[1] <= a[0]))
                    {
                        disjoint = false;
                        break;
                    }
                }
            }
            if (disjoint)
            {
                bestKept = Math.Max(bestKept, chosen.Count);
            }
        }
        return n - bestKept;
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

    // Arrays.deepEquals for long[][].
    private static bool DeepEquals(long[][] x, long[][] y)
    {
        if (x.Length != y.Length)
        {
            return false;
        }
        for (int i = 0; i < x.Length; i++)
        {
            if (!x[i].SequenceEqual(y[i]))
            {
                return false;
            }
        }
        return true;
    }

    // Arrays.toString for long[]: [1, 2, 3].
    private static string Fmt(IEnumerable<long> values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    // Arrays.deepToString for long[][]: [[1, 2], [3, 4]].
    private static string DeepFmt(long[][] rows)
    {
        return "[" + string.Join(", ", rows.Select(row => Fmt(row))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][][] inputs =
        {
            new long[][] { new long[] { 7, 9 }, new long[] { 2, 4 }, new long[] { 5, 8 } },
            new long[][] { },
            new long[][] { new long[] { 1, 5 } },
            new long[][] { new long[] { 0, 1 }, new long[] { 1, 2 }, new long[] { 2, 3 } },              // touching intervals are fine
            new long[][] { new long[] { 1, 3 }, new long[] { 1, 3 }, new long[] { 1, 3 } },              // identical intervals
            new long[][] { new long[] { 1, 10 }, new long[] { 2, 3 }, new long[] { 4, 5 }, new long[] { 6, 7 } },     // drop the long one, keep three
            new long[][] { new long[] { 1, 4 }, new long[] { 2, 5 }, new long[] { 3, 6 } },
            new long[][] { new long[] { 1, 2 }, new long[] { 2, 3 }, new long[] { 3, 4 }, new long[] { 1, 3 } },
            new long[][] { new long[] { 5, 6 }, new long[] { 1, 2 }, new long[] { 3, 4 } },              // unsorted but already disjoint
        };
        int[] expecteds = { 1, 0, 0, 0, 2, 1, 2, 1, 0 };

        int testNumber = 0;
        for (int idx = 0; idx < inputs.Length; idx++)
        {
            testNumber++;
            int caseResult = MinRemovalsNonOverlapping.MinRemovals(inputs[idx]);
            Check(testNumber, caseResult == expecteds[idx], DeepFmt(inputs[idx]) + " | Expected: " + expecteds[idx]
                    + ", Got: " + caseResult);
        }

        testNumber++;
        long[][] original = new long[][] { new long[] { 7, 9 }, new long[] { 2, 4 }, new long[] { 5, 8 } };
        long[][] snapshot = new long[][] { new long[] { 7, 9 }, new long[] { 2, 4 }, new long[] { 5, 8 } };
        MinRemovalsNonOverlapping.MinRemovals(original);
        Check(testNumber, DeepEquals(original, snapshot), "input is not modified");

        testNumber++;
        JavaRandom rng = new JavaRandom(10);
        List<long[][]> bad = new List<long[][]>();
        for (int round = 0; round < 400; round++)
        {
            long[][] randomIntervals = new long[rng.NextInt(9)][];
            for (int j = 0; j < randomIntervals.Length; j++)
            {
                long start = rng.NextInt(9);
                randomIntervals[j] = new long[] { start, start + rng.NextInt(4) + 1 };
            }
            if (MinRemovalsNonOverlapping.MinRemovals(randomIntervals) != MinRemovalsNonOverlapping.MinRemovalsBruteForce(randomIntervals))
            {
                bad.Add(randomIntervals);
            }
        }
        Check(testNumber, bad.Count == 0, "400 seeded random sets match the subset oracle | Bad: "
                + (bad.Count == 0 ? "[]" : DeepFmt(bad[0])));

        return failures > 0 ? 1 : 0;
    }
}
