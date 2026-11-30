/*
 * This problem was asked by Google.
 *
 * Given a set of closed intervals, find the smallest set of numbers that
 * covers all the intervals. If there are multiple smallest sets, return
 * any of them.
 *
 * For example, given the intervals [0, 3], [2, 6], [3, 4], [6, 9], one set
 * of numbers that covers all these intervals is {3, 6}
 *
 * This problem was asked by Microsoft.
 *
 * Let X be a set of n intervals on the real line. We say that a set of
 * points P "stabs" X if every interval in X contains at least one point in
 * P. Compute the smallest set of points that stabs X.
 *
 * For example, given the intervals [(1, 4), (4, 5), (7, 9), (9, 12)], you
 * should return [4, 9]
 *
 * (Same problem as above, so the same function solves it. Here the answer
 * is unique: (1, 4) and (4, 5) share only the point 4, and (7, 9) and
 * (9, 12) share only the point 9.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_intervals_MinPointsCoveringIntervals;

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

public static class MinPointsCoveringIntervals
{
    /// <summary>
    /// Greedy by right endpoint. Sort intervals by end; walk through them, and whenever an interval isn't already
    /// covered by the last chosen point, choose that interval's end. The end is the furthest-right point
    /// that still covers the current interval, so it covers as many of the following intervals as any choice
    /// could. Intervals are closed, so an interval starting exactly at the last chosen point is covered.
    ///
    /// Each interval is a {start, end} pair. Returns a sorted array of points. The input is not modified. Any
    /// smallest set is acceptable, and this one may differ from the prompt's {3, 6} while having the same size.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static long[] MinCoverPoints(long[][] intervals)
    {
        long[][] sorted = intervals.OrderBy(interval => interval[1]).ToArray();
        List<long> points = new List<long>();
        foreach (long[] interval in sorted)
        {
            if (points.Count == 0 || interval[0] > points[points.Count - 1])
            {
                points.Add(interval[1]);
            }
        }
        long[] result = new long[points.Count];
        for (int i = 0; i < result.Length; i++)
        {
            result[i] = points[i];
        }
        return result;
    }

    /// <summary>Independent validity check: does every interval contain some point?</summary>
    public static bool Covers(long[] points, long[][] intervals)
    {
        foreach (long[] interval in intervals)
        {
            bool hit = false;
            foreach (long p in points)
            {
                if (interval[0] <= p && p <= interval[1])
                {
                    hit = true;
                    break;
                }
            }
            if (!hit)
            {
                return false;
            }
        }
        return true;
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

    private static long[][] DeepCopy(long[][] intervals)
    {
        long[][] copy = new long[intervals.Length][];
        for (int i = 0; i < intervals.Length; i++)
        {
            copy[i] = (long[])intervals[i].Clone();
        }
        return copy;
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

        string[] names =
        {
            "prompt example", "disjoint intervals need one point each", "nested intervals",
            "single interval", "empty input", "all share a common point", "closed intervals touching at an endpoint"
        };
        long[][][] inputs =
        {
            new long[][] { new long[] { 0, 3 }, new long[] { 2, 6 }, new long[] { 3, 4 }, new long[] { 6, 9 } },
            new long[][] { new long[] { 1, 2 }, new long[] { 3, 4 }, new long[] { 5, 6 } },
            new long[][] { new long[] { 1, 10 }, new long[] { 2, 3 }, new long[] { 4, 5 } },
            new long[][] { new long[] { 4, 8 } },
            new long[][] { },
            new long[][] { new long[] { 1, 5 }, new long[] { 2, 6 }, new long[] { 3, 7 } },
            new long[][] { new long[] { 1, 2 }, new long[] { 2, 3 } },
        };
        int[] expectedSizes = { 2, 3, 2, 1, 0, 1, 1 };
        for (int idx = 0; idx < names.Length; idx++)
        {
            long[][] snapshot = DeepCopy(inputs[idx]);
            long[] got = MinPointsCoveringIntervals.MinCoverPoints(inputs[idx]);
            bool caseOk = got.Length == expectedSizes[idx] && MinPointsCoveringIntervals.Covers(got, inputs[idx])
                    && DeepEquals(inputs[idx], snapshot);
            Check(idx + 1, caseOk, names[idx] + " | Expected size: " + expectedSizes[idx] + ", Got: " + Fmt(got));
        }

        long[][] stabbing = new long[][] { new long[] { 1, 4 }, new long[] { 4, 5 }, new long[] { 7, 9 }, new long[] { 9, 12 } };
        long[] stabPoints = MinPointsCoveringIntervals.MinCoverPoints(stabbing);
        Check(names.Length + 1,
                stabPoints.SequenceEqual(new long[] { 4, 9 }) && MinPointsCoveringIntervals.Covers(stabPoints, stabbing),
                "stabbing prompt example | Expected: [4, 9], Got: " + Fmt(stabPoints));

        // Exhaustive oracle: try every subset of the candidate points 0..12 and keep the smallest that covers.
        JavaRandom rng = new JavaRandom(30);
        List<long[][]> bad = new List<long[][]>();
        for (int round = 0; round < 300; round++)
        {
            long[][] randomIntervals = new long[rng.NextInt(7)][];
            for (int j = 0; j < randomIntervals.Length; j++)
            {
                long start = rng.NextInt(9);
                randomIntervals[j] = new long[] { start, start + rng.NextInt(5) };
            }
            int smallest = int.MaxValue;
            for (int mask = 0; mask < (1 << 13); mask++)
            {
                int size = System.Numerics.BitOperations.PopCount((uint)mask);
                if (size >= smallest)
                {
                    continue;
                }
                long[] combo = new long[size];
                int k = 0;
                for (int p = 0; p < 13; p++)
                {
                    if (((mask >> p) & 1) != 0)
                    {
                        combo[k++] = p;
                    }
                }
                if (MinPointsCoveringIntervals.Covers(combo, randomIntervals))
                {
                    smallest = size;
                }
            }
            if (MinPointsCoveringIntervals.MinCoverPoints(randomIntervals).Length != smallest)
            {
                bad.Add(randomIntervals);
            }
        }
        Check(names.Length + 2, bad.Count == 0, "300 seeded random sets: size equals the exhaustive minimum | Bad: "
                + (bad.Count == 0 ? "[]" : DeepFmt(bad[0])));

        return failures > 0 ? 1 : 0;
    }
}
