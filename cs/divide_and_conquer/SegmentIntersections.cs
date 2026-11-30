/*
 * This problem was asked by Facebook.
 *
 * Suppose you are given two lists of n points, one list p1, p2, ..., pn on
 * the line y = 0 and the other list q1, q2, ..., qn on the line y = 1.
 * Imagine a set of n line segments connecting each point pi to qi. Write an
 * algorithm to determine how many pairs of the line segments intersect.
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_divide_and_conquer_SegmentIntersections;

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

public static class SegmentIntersections
{
    /// <summary>
    /// Segments i and j cross exactly when their endpoints are in opposite order on the two lines:
    /// (p[i] - p[j]) * (q[i] - q[j]) &lt; 0. Sort the segments by their bottom point p; then a crossing pair is
    /// precisely a pair whose top points q appear out of order, i.e. an inversion in the resulting q sequence.
    /// Count inversions with merge sort (the same technique as CountInversions in this folder).
    /// <para>Segments that share an endpoint (equal p or equal q) touch at that point; this is not counted as a
    /// crossing. Ties in p are sorted by q so they never register as inversions, and the inversion count is
    /// strict, so equal q's are not inversions either.</para>
    /// <para>Throws <see cref="ArgumentException"/> if the arrays have different lengths.</para>
    /// <para>Time Complexity: O(n log n)</para>
    /// <para>Space Complexity: O(n)</para>
    /// </summary>
    public static long CountIntersections(int[] p, int[] q)
    {
        if (p.Length != q.Length)
        {
            throw new ArgumentException("p and q must have the same length");
        }
        int n = p.Length;
        long[][] segments = new long[n][];
        for (int i = 0; i < n; i++)
        {
            segments[i] = new long[] { p[i], q[i] };
        }
        Array.Sort(segments, (a, b) => a[0] != b[0] ? a[0].CompareTo(b[0]) : a[1].CompareTo(b[1]));
        int[] tops = new int[n];
        for (int i = 0; i < n; i++)
        {
            tops[i] = (int)segments[i][1];
        }
        return SortAndCount(tops, new int[n], 0, n);
    }

    /// <summary>Sorts values[from, to) using buffer as scratch space and returns the number of strict inversions inside it.</summary>
    private static long SortAndCount(int[] values, int[] buffer, int from, int to)
    {
        if (to - from <= 1)
        {
            return 0;
        }
        int mid = from + (to - from) / 2;
        long crossings = SortAndCount(values, buffer, from, mid) + SortAndCount(values, buffer, mid, to);
        int i = from;
        int j = mid;
        int k = from;
        while (i < mid && j < to)
        {
            if (values[i] <= values[j])
            {
                buffer[k++] = values[i++];
            }
            else
            {
                buffer[k++] = values[j++];
                crossings += mid - i;          // values[j] is below every remaining left value
            }
        }
        while (i < mid)
        {
            buffer[k++] = values[i++];
        }
        while (j < to)
        {
            buffer[k++] = values[j++];
        }
        Array.Copy(buffer, from, values, from, to - from);
        return crossings;
    }

    /// <summary>Independent oracle: test every pair of segments with the opposite-order condition (computed in long).</summary>
    public static long CountIntersectionsBruteForce(int[] p, int[] q)
    {
        int n = p.Length;
        long count = 0;
        for (int i = 0; i < n; i++)
        {
            for (int j = i + 1; j < n; j++)
            {
                // Compare signs: the long product of two int differences can overflow.
                if (Math.Sign((long)p[i] - p[j]) * Math.Sign((long)q[i] - q[j]) < 0)
                {
                    count++;
                }
            }
        }
        return count;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // p = 1, 2, 3 and q = 3, 2, 1: every pair crosses (an X pattern and a third segment).
        long result = SegmentIntersections.CountIntersections(new int[] { 1, 2, 3 }, new int[] { 3, 2, 1 });
        Check(1, result == 3, $"fully reversed, all 3 pairs cross | Expected: 3, Got: {result}");

        result = SegmentIntersections.CountIntersections(new int[] { 1, 2, 3 }, new int[] { 1, 2, 3 });
        Check(2, result == 0, $"parallel segments | Expected: 0, Got: {result}");

        result = SegmentIntersections.CountIntersections(new int[] { 1, 2 }, new int[] { 2, 1 });
        Check(3, result == 1, $"a single X | Expected: 1, Got: {result}");

        // Unsorted p: segments are (3 -> 1), (1 -> 2), (2 -> 3).
        // Pairs: (3,1)&(1,2) cross, (3,1)&(2,3) cross, (1,2)&(2,3) don't.
        result = SegmentIntersections.CountIntersections(new int[] { 3, 1, 2 }, new int[] { 1, 2, 3 });
        Check(4, result == 2, $"unsorted bottom points | Expected: 2, Got: {result}");

        Check(5, SegmentIntersections.CountIntersections(new int[0], new int[0]) == 0
            && SegmentIntersections.CountIntersections(new int[] { 4 }, new int[] { 9 }) == 0,
            "zero or one segment | Expected: 0");

        // Shared endpoints: (1 -> 5), (1 -> 7) share the bottom point; (2 -> 7) shares the top with the second.
        result = SegmentIntersections.CountIntersections(new int[] { 1, 1, 2 }, new int[] { 5, 7, 7 });
        Check(6, result == 0, $"segments that only meet at a shared endpoint do not count | Expected: 0, Got: {result}");

        bool threw = false;
        try
        {
            SegmentIntersections.CountIntersections(new int[] { 1, 2 }, new int[] { 1 });
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(7, threw, "mismatched lengths raise ArgumentException");

        JavaRandom rng = new JavaRandom(14);
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            int n = rng.NextInt(13);
            int[] p = new int[n];
            int[] q = new int[n];
            for (int idx = 0; idx < n; idx++)
            {
                p[idx] = rng.NextInt(10);
            }
            for (int idx = 0; idx < n; idx++)
            {
                q[idx] = rng.NextInt(10);
            }
            if (SegmentIntersections.CountIntersections(p, q) != SegmentIntersections.CountIntersectionsBruteForce(p, q))
            {
                bad++;
            }
        }
        Check(8, bad == 0, $"500 seeded random inputs (ties included) match the O(n^2) oracle | Bad: {bad}");

        // Extreme int values must not overflow the pair comparison or the sort.
        long extreme = SegmentIntersections.CountIntersections(new int[] { int.MinValue, int.MaxValue, 0 },
            new int[] { int.MaxValue, int.MinValue, 0 });
        Check(9, extreme == 3 && extreme == SegmentIntersections.CountIntersectionsBruteForce(
                new int[] { int.MinValue, int.MaxValue, 0 }, new int[] { int.MaxValue, int.MinValue, 0 }),
            $"extreme int endpoints (MIN_VALUE / MAX_VALUE) do not overflow | Expected: 3, Got: {extreme}");

        return failures > 0 ? 1 : 0;
    }
}
