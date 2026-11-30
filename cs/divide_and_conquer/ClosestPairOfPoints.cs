/*
 * This problem was asked by Google.
 *
 * Given a set of points (x, y) on a 2D cartesian plane, find the two closest
 * points. For example, given the points [(1, 1), (-1, -1), (3, 4), (6, 1),
 * (-1, -6), (-4, -3)], return [(-1, -1), (1, 1)]
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_divide_and_conquer_ClosestPairOfPoints;

/// <summary>A point with integer coordinates; natural order is by x, then by y (like Python tuples).</summary>
public sealed record Point(long X, long Y) : IComparable<Point>
{
    public int CompareTo(Point? other)
    {
        if (other is null)
        {
            return 1;
        }
        int byX = X.CompareTo(other.X);
        return byX != 0 ? byX : Y.CompareTo(other.Y);
    }

    public override string ToString()
    {
        return "(" + X.ToString(CultureInfo.InvariantCulture) + ", " + Y.ToString(CultureInfo.InvariantCulture) + ")";
    }
}

public static class ClosestPairOfPoints
{
    /// <summary>Squared distance, computed with exact arithmetic (overflow throws OverflowException, an ArithmeticException).</summary>
    private static long Squared(Point p, Point q)
    {
        long dx = checked(p.X - q.X);
        long dy = checked(p.Y - q.Y);
        return checked(checked(dx * dx) + checked(dy * dy));
    }

    /// <summary>Result of solving a range: best squared distance, the pair, and the range's points sorted by y.</summary>
    private sealed record Solution(long Best, Point P, Point Q, List<Point> ByY);

    private static readonly Comparison<Point> ByYThenX = (a, b) =>
    {
        int byY = a.Y.CompareTo(b.Y);
        return byY != 0 ? byY : a.X.CompareTo(b.X);
    };

    /// <summary>
    /// Divide and conquer. Sort by x, split into a left and right half, and find the closest pair inside each half
    /// recursively. The best pair could still straddle the dividing line, but only points within delta (the best
    /// distance so far) of the line can take part, and when those are listed by y, each only needs comparing with
    /// the next few (at most 7) points above it, since that many points fit in a delta x 2*delta box with all
    /// pairwise distances at least delta. So the merge step is linear and the whole algorithm O(n log n), against
    /// O(n^2) for trying every pair.
    ///
    /// Distances are compared squared, so integer coordinates stay exact (computed with checked arithmetic: coordinates
    /// within +-1.5e9 are always safe in a long). Returns the pair as an array [p, q] with p &lt;= q (the prompt's
    /// example gives [(-1, -1), (1, 1)]); when several pairs tie, one of them is returned. Duplicate points are
    /// distance 0 apart and are returned if present. At least two points are needed
    /// (ArgumentException otherwise). The input list is not modified.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static Point[] ClosestPair(IReadOnlyList<Point> points)
    {
        if (points.Count < 2)
        {
            throw new ArgumentException("need at least two points");
        }
        List<Point> byX = new List<Point>(points);
        byX.Sort();
        Solution result = Solve(byX, 0, byX.Count);
        Point[] pair = { result.P, result.Q };
        Array.Sort(pair);
        return pair;
    }

    private static Solution Solve(List<Point> byX, int lo, int hi)
    {
        if (hi - lo <= 3)
        {
            List<Point> chunk = byX.GetRange(lo, hi - lo);
            long chunkBest = long.MaxValue;
            Point? bp = null;
            Point? bq = null;
            for (int ci = 0; ci < chunk.Count; ci++)
            {
                for (int cj = ci + 1; cj < chunk.Count; cj++)
                {
                    long cd = Squared(chunk[ci], chunk[cj]);
                    if (bp == null || cd < chunkBest)
                    {
                        chunkBest = cd;
                        bp = chunk[ci];
                        bq = chunk[cj];
                    }
                }
            }
            chunk.Sort(ByYThenX);
            return new Solution(chunkBest, bp!, bq!, chunk);
        }
        int mid = (lo + hi) >>> 1;
        long line = byX[mid].X;
        Solution left = Solve(byX, lo, mid);
        Solution right = Solve(byX, mid, hi);
        long best;
        Point p;
        Point q;
        if (left.Best <= right.Best)
        {
            best = left.Best;
            p = left.P;
            q = left.Q;
        }
        else
        {
            best = right.Best;
            p = right.P;
            q = right.Q;
        }
        List<Point> yLeft = left.ByY;
        List<Point> yRight = right.ByY;
        List<Point> merged = new List<Point>(yLeft.Count + yRight.Count);   // merge the two halves by y
        int i = 0;
        int j = 0;
        while (i < yLeft.Count && j < yRight.Count)
        {
            if (ByYThenX(yLeft[i], yRight[j]) <= 0)
            {
                merged.Add(yLeft[i++]);
            }
            else
            {
                merged.Add(yRight[j++]);
            }
        }
        merged.AddRange(yLeft.GetRange(i, yLeft.Count - i));
        merged.AddRange(yRight.GetRange(j, yRight.Count - j));

        List<Point> strip = new List<Point>();
        foreach (Point point in merged)
        {
            long dx = point.X - line;
            if (checked(dx * dx) < best)
            {
                strip.Add(point);
            }
        }
        for (int a = 0; a < strip.Count; a++)
        {
            for (int b = a + 1; b < strip.Count; b++)
            {
                long dy = strip[b].Y - strip[a].Y;
                if (checked(dy * dy) >= best)
                {
                    break;
                }
                long d = Squared(strip[a], strip[b]);
                if (d < best)
                {
                    best = d;
                    p = strip[a];
                    q = strip[b];
                }
            }
        }
        return new Solution(best, p, q, merged);
    }

    /// <summary>Independent oracle: the smallest squared distance over every pair.</summary>
    public static long ClosestDistanceByBruteForce(IReadOnlyList<Point> points)
    {
        long best = long.MaxValue;
        for (int i = 0; i < points.Count; i++)
        {
            for (int j = i + 1; j < points.Count; j++)
            {
                best = Math.Min(best, Squared(points[i], points[j]));
            }
        }
        return best;
    }

    /// <summary>Test hook: Java tests call the private squared(); exposed internally for the C# tests.</summary>
    internal static long SquaredDistance(Point p, Point q)
    {
        return Squared(p, q);
    }
}

/// <summary>Exact port of java.util.Random's 48-bit linear congruential generator.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long seedValue)
    {
        seed = (seedValue ^ 0x5DEECE66DL) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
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
            return unchecked((int)((bound * (long)r) >> 31));
        }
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
        return r;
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

    private static List<Point> Pts(params long[] coordinates)
    {
        List<Point> list = new List<Point>();
        for (int i = 0; i < coordinates.Length; i += 2)
        {
            list.Add(new Point(coordinates[i], coordinates[i + 1]));
        }
        return list;
    }

    private static int Count(List<Point> list, Point p)
    {
        int total = 0;
        foreach (Point item in list)
        {
            if (item.Equals(p))
            {
                total++;
            }
        }
        return total;
    }

    private static string Fmt(Point[] items)
    {
        return "[" + string.Join(", ", items.Select(item => item.ToString())) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<Point> points = Pts(1, 1, -1, -1, 3, 4, 6, 1, -1, -6, -4, -3);
        Point[] result = ClosestPairOfPoints.ClosestPair(points);
        Check(1, result.SequenceEqual(new[] { new Point(-1, -1), new Point(1, 1) }),
            "prompt example | Expected: [(-1, -1), (1, 1)], Got: " + Fmt(result));

        Check(2, ClosestPairOfPoints.ClosestPair(Pts(0, 0, 3, 4)).SequenceEqual(new[] { new Point(0, 0), new Point(3, 4) }),
            "exactly two points");
        Check(3, ClosestPairOfPoints.ClosestPair(Pts(2, 2, 9, 9, 2, 2, 0, 5)).SequenceEqual(new[] { new Point(2, 2), new Point(2, 2) }),
            "duplicate points are at distance 0");

        result = ClosestPairOfPoints.ClosestPair(Pts(0, 0, 10, 0, 5, 1, 5, -1, 20, 20));
        Check(4, result.SequenceEqual(new[] { new Point(5, -1), new Point(5, 1) }),
            "a close pair that straddles the middle | Got: " + Fmt(result));

        int errors = 0;
        foreach (List<Point> badList in new List<List<Point>> { Pts(), Pts(1, 1) })
        {
            try
            {
                ClosestPairOfPoints.ClosestPair(badList);
                errors++;
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(5, errors == 0, "fewer than two points raises ArgumentException");

        List<Point> original = new List<Point>(points);
        ClosestPairOfPoints.ClosestPair(points);
        ClosestPairOfPoints.ClosestPair(points.AsReadOnly());
        Check(6, points.SequenceEqual(original), "the input list is not reordered (an unmodifiable list works too)");

        JavaRandom rng = new JavaRandom(147);
        int bad = 0;
        int[] spans = { 3, 10, 1000 };
        for (int round = 0; round < 1500; round++)
        {
            int span = spans[rng.NextInt(spans.Length)];
            List<Point> list = new List<Point>();
            int size = 2 + rng.NextInt(39);
            for (int k = 0; k < size; k++)
            {
                long px = rng.NextInt(2 * span + 1) - span;
                long py = rng.NextInt(2 * span + 1) - span;
                list.Add(new Point(px, py));
            }
            Point[] roundPair = ClosestPairOfPoints.ClosestPair(list);
            Point p = roundPair[0];
            Point q = roundPair[1];
            long dx = p.X - q.X;
            long dy = p.Y - q.Y;
            if (dx * dx + dy * dy != ClosestPairOfPoints.ClosestDistanceByBruteForce(list) || Count(list, p) < 1
                || Count(list, q) < 1 || (p.Equals(q) && Count(list, p) < 2))
            {
                bad++;
            }
        }
        Check(7, bad == 0, "1500 seeded random point sets: the pair returned is at the true minimum distance and "
            + "really comes from the input (dense and sparse sets) | Bad: " + bad);

        int n = 50_000;
        List<Point> big = new List<Point>();
        for (int m = 0; m < n; m++)
        {
            long bx = rng.NextInt(2_000_000_001) - 1_000_000_000;
            long byy = rng.NextInt(2_000_000_001) - 1_000_000_000;
            big.Add(new Point(bx, byy));
        }
        Point[] pair = ClosestPairOfPoints.ClosestPair(big);
        List<Point> sample = new List<Point>(big);
        sample.Sort();
        long neighbourBest = long.MaxValue;
        for (int s = 0; s + 1 < sample.Count; s++)
        {
            neighbourBest = Math.Min(neighbourBest, ClosestPairOfPoints.SquaredDistance(sample[s], sample[s + 1]));
        }
        Check(8, ClosestPairOfPoints.SquaredDistance(pair[0], pair[1]) <= neighbourBest,
            "50000 points in O(n log n): never worse than the best of the x-sorted neighbours");

        List<Point> line = new List<Point>();
        for (long t = 0; t < 30_000; t++)
        {
            line.Add(new Point(t * 7919 % 100_003, 5));
        }
        pair = ClosestPairOfPoints.ClosestPair(line);
        long[] xs = line.Select(pt => pt.X).OrderBy(v => v).ToArray();
        long smallestGap = long.MaxValue;                       // on a line the closest pair is adjacent in order
        for (int g = 0; g + 1 < xs.Length; g++)
        {
            smallestGap = Math.Min(smallestGap, xs[g + 1] - xs[g]);
        }
        Check(9, Math.Abs(pair[0].X - pair[1].X) == smallestGap,
            "30000 collinear points (every strip point shares a y): the smallest gap " + smallestGap + " is found");

        return failures > 0 ? 1 : 0;
    }
}
