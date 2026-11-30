/*
 * This problem was asked by LinkedIn.
 *
 * Given a list of points, a central point, and an integer k, find the
 * nearest k points from the central point.
 *
 * For example, given the list of points [(0, 0), (5, 4), (3, 1)], the
 * central point (1, 2), and k = 2, return [(0, 0), (3, 1)].
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_heap_KNearestPoints;

public static class KNearestPoints
{
    private sealed record Keyed(long Distance, int Index, int[] Point);

    /// <summary>
    /// Squared Euclidean distance orders points identically to true distance, so no square roots are needed. A
    /// bounded max-heap of size k (the k best seen so far, worst on top) is kept while scanning, which is faster
    /// than a full sort when k is much smaller than n.
    ///
    /// Tie rule: points at equal distance are ordered by their position in the input (the index is part of the
    /// key), so the result is deterministic. Results come back nearest first. If k >= points.Length all points are
    /// returned; k &lt;= 0 returns an empty array. Points and the center are {x, y} pairs; the input is not modified
    /// (the returned arrays are the input's point arrays).
    ///
    /// Coordinates are ints; distances are exact longs (checked arithmetic throws OverflowException, an
    /// ArithmeticException, if a squared distance would exceed the long range, which needs coordinates differing
    /// by more than about 2^31).
    ///
    /// Time Complexity: O(n log k)
    /// Space Complexity: O(k)
    /// </summary>
    public static int[][] KNearest(int[][] points, int[] center, int k)
    {
        if (k <= 0)
        {
            return new int[0][];
        }

        long cx = center[0];
        long cy = center[1];
        // Max-heap: the worst kept entry (largest distance, then latest index) is on top.
        Comparer<(long, int)> worstFirst = Comparer<(long, int)>.Create((x, y) =>
        {
            int byDistance = y.Item1.CompareTo(x.Item1);
            return byDistance != 0 ? byDistance : y.Item2.CompareTo(x.Item2);
        });
        PriorityQueue<Keyed, (long, int)> heap = new PriorityQueue<Keyed, (long, int)>(worstFirst);
        for (int index = 0; index < points.Length; index++)
        {
            long dx = points[index][0] - cx;
            long dy = points[index][1] - cy;
            long distance = checked(checked(dx * dx) + checked(dy * dy));
            heap.Enqueue(new Keyed(distance, index, points[index]), (distance, index));
            if (heap.Count > k)
            {
                heap.Dequeue();
            }
        }

        List<Keyed> kept = new List<Keyed>();
        foreach (var entry in heap.UnorderedItems)
        {
            kept.Add(entry.Element);
        }
        List<Keyed> sortedKept = kept.OrderBy(item => item.Distance).ThenBy(item => item.Index).ToList();
        int[][] result = new int[sortedKept.Count][];
        for (int i = 0; i < sortedKept.Count; i++)
        {
            result[i] = sortedKept[i].Point;
        }
        return result;
    }
}

// --- Test Suite ---

/// <summary>Exact port of java.util.Random's 48-bit LCG.</summary>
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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
        }
        return r;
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

    private static int[][] DeepCopy(int[][] points)
    {
        int[][] copy = new int[points.Length][];
        for (int i = 0; i < points.Length; i++)
        {
            copy[i] = (int[])points[i].Clone();
        }
        return copy;
    }

    private static bool DeepEquals(int[][] a, int[][] b)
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

    private static string Str(int[] values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    private static string DeepStr(int[][] values)
    {
        return "[" + string.Join(", ", values.Select(Str)) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        (int[][] Points, int[] Center, int K, int[][] Expected)[] testCases =
        {
            (new int[][] { new[] { 0, 0 }, new[] { 5, 4 }, new[] { 3, 1 } }, new[] { 1, 2 }, 2, new int[][] { new[] { 0, 0 }, new[] { 3, 1 } }),
            (new int[][] { new[] { 0, 0 }, new[] { 5, 4 }, new[] { 3, 1 } }, new[] { 1, 2 }, 1, new int[][] { new[] { 0, 0 } }),
            (new int[][] { new[] { 0, 0 }, new[] { 5, 4 }, new[] { 3, 1 } }, new[] { 1, 2 }, 3, new int[][] { new[] { 0, 0 }, new[] { 3, 1 }, new[] { 5, 4 } }),
            (new int[][] { new[] { 0, 0 }, new[] { 5, 4 }, new[] { 3, 1 } }, new[] { 1, 2 }, 10, new int[][] { new[] { 0, 0 }, new[] { 3, 1 }, new[] { 5, 4 } }),   // k larger than n
            (new int[][] { new[] { 0, 0 }, new[] { 5, 4 }, new[] { 3, 1 } }, new[] { 1, 2 }, 0, new int[0][]),
            (new int[0][], new[] { 0, 0 }, 3, new int[0][]),
            (new int[][] { new[] { 1, 0 }, new[] { 0, 1 }, new[] { -1, 0 }, new[] { 5, 5 } }, new[] { 0, 0 }, 2, new int[][] { new[] { 1, 0 }, new[] { 0, 1 } }),
            (new int[][] { new[] { 0, 0 }, new[] { 0, 0 }, new[] { 9, 9 } }, new[] { 0, 0 }, 2, new int[][] { new[] { 0, 0 }, new[] { 0, 0 } }),            // duplicate points
            (new int[][] { new[] { -3, -4 }, new[] { 3, 4 }, new[] { 1, 1 } }, new[] { 0, 0 }, 1, new int[][] { new[] { 1, 1 } }),                  // negative coordinates
        };

        int number = 0;
        foreach (var testCase in testCases)
        {
            number++;
            int[][] points = testCase.Points;
            int[] center = testCase.Center;
            int k = testCase.K;
            int[][] expected = testCase.Expected;
            int[][] snapshot = DeepCopy(points);
            int[][] result = KNearestPoints.KNearest(points, center, k);
            bool ok = DeepEquals(result, expected) && DeepEquals(points, snapshot);
            Check(number, ok, "center=" + Str(center) + ", k=" + k + ", points=" + DeepStr(points)
                    + " | Expected: " + DeepStr(expected) + ", Got: " + DeepStr(result));
        }

        number++;
        int[][] extreme = { new[] { int.MaxValue, int.MaxValue }, new[] { int.MinValue, 0 }, new[] { 1, 1 } };
        int[][] nearest = KNearestPoints.KNearest(extreme, new[] { 0, 0 }, 2);
        Check(number, DeepEquals(nearest, new int[][] { new[] { 1, 1 }, new[] { int.MinValue, 0 } }),
                "extreme int coordinates are handled with exact long distances | Got: " + DeepStr(nearest));

        number++;
        JavaRandom rng = new JavaRandom(77);
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            int[][] points = new int[rng.NextInt(30)][];
            for (int i = 0; i < points.Length; i++)
            {
                int px = rng.NextInt(11) - 5;
                int py = rng.NextInt(11) - 5;
                points[i] = new[] { px, py };
            }
            int cxRandom = rng.NextInt(11) - 5;
            int cyRandom = rng.NextInt(11) - 5;
            int[] center = { cxRandom, cyRandom };
            int k = rng.NextInt(35) - 2;
            // Oracle: stable full sort by squared distance.
            int[] order = Enumerable.Range(0, points.Length)
                    .OrderBy(idx => (long)(points[idx][0] - center[0]) * (points[idx][0] - center[0])
                            + (long)(points[idx][1] - center[1]) * (points[idx][1] - center[1]))
                    .ToArray();
            int expectedSize = Math.Max(0, Math.Min(k, points.Length));
            int[][] expected = new int[expectedSize][];
            for (int i = 0; i < expectedSize; i++)
            {
                expected[i] = points[order[i]];
            }
            if (!DeepEquals(KNearestPoints.KNearest(points, center, k), expected))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "500 seeded random point sets match a stable full sort | Mismatches: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
