/*
 * This problem was asked by Google.
 *
 * Given two rectangles on a 2D graph, return the area of their
 * intersection. If the rectangles don't intersect, return 0.
 *
 * For example, given the following rectangles:
 *
 * {
 *     "top_left": (1, 4),
 *     "dimensions": (3, 3) # width, height
 * }
 *
 * and
 *
 * {
 *     "top_left": (0, 5),
 *     "dimensions": (4, 3) # width, height
 * }
 *
 * return 6.
 *
 * (In C# a rectangle is `new Rect(x, y, width, height)`, where (x, y) is the top_left corner.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_geometry_RectangleIntersectionArea;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeded tests reproduce Java's streams.</summary>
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

/// <summary>A rectangle given by its top-left corner (x, y) and its dimensions; y grows upward.</summary>
public record Rect(double X, double Y, double Width, double Height);

public static class RectangleIntersectionArea
{
    /// <summary>{left, bottom, right, top}; y grows upward, so height extends *down* from the top-left corner.</summary>
    private static double[] Bounds(Rect rect)
    {
        if (double.IsNaN(rect.Width) || double.IsNaN(rect.Height) || double.IsNaN(rect.X) || double.IsNaN(rect.Y))
        {
            throw new ArgumentException("rectangle values must not be NaN");
        }
        if (rect.Width < 0 || rect.Height < 0)
        {
            throw new ArgumentException("dimensions must be non-negative");
        }
        return new double[] { rect.X, rect.Y - rect.Height, rect.X + rect.Width, rect.Y };
    }

    /// <summary>
    /// Two axis-aligned rectangles intersect in another axis-aligned rectangle (or nothing). Along each axis the
    /// overlap is min(right edges) - max(left edges); if either overlap is zero or negative, the rectangles are
    /// disjoint or only touch along an edge or corner, and the area is 0. Otherwise the area is width * height of
    /// the overlap.
    ///
    /// Rectangles are given with y increasing upward, as in the prompt's example. Negative dimensions (or NaN
    /// values) raise ArgumentException.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public static double IntersectionArea(Rect a, Rect b)
    {
        double[] boxA = Bounds(a);
        double[] boxB = Bounds(b);

        double overlapWidth = Math.Min(boxA[2], boxB[2]) - Math.Max(boxA[0], boxB[0]);
        double overlapHeight = Math.Min(boxA[3], boxB[3]) - Math.Max(boxA[1], boxB[1]);
        if (overlapWidth <= 0 || overlapHeight <= 0)
        {
            return 0;
        }
        return overlapWidth * overlapHeight;
    }

    /// <summary>Independent oracle for integer rectangles: count the unit cells covered by both.</summary>
    public static long IntersectionAreaByCells(Rect a, Rect b)
    {
        HashSet<long> cellsA = Cells(a);
        HashSet<long> cellsB = Cells(b);
        long count = 0;
        foreach (long cell in cellsA)
        {
            if (cellsB.Contains(cell))
            {
                count++;
            }
        }
        return count;
    }

    private static HashSet<long> Cells(Rect rect)
    {
        double[] box = Bounds(rect);
        if (box[0] != Math.Round(box[0]) || box[1] != Math.Round(box[1]) || box[2] != Math.Round(box[2]) || box[3] != Math.Round(box[3]))
        {
            throw new ArgumentException("the cell oracle needs integer rectangles");
        }
        HashSet<long> result = new HashSet<long>();
        for (long x = (long)box[0]; x < (long)box[2]; x++)
        {
            for (long y = (long)box[1]; y < (long)box[3]; y++)
            {
                result.Add((x << 32) ^ (y & 0xffffffffL));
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

    private static Rect MakeRect(double x, double y, double w, double h)
    {
        return new Rect(x, y, w, h);
    }

    /// <summary>Formats a double like Java's String.valueOf(double) for the values used here (6.0, 0.75).</summary>
    private static string JavaDouble(double d)
    {
        if (double.IsNaN(d))
        {
            return "NaN";
        }
        if (double.IsPositiveInfinity(d))
        {
            return "Infinity";
        }
        if (double.IsNegativeInfinity(d))
        {
            return "-Infinity";
        }
        if (d == Math.Floor(d) && Math.Abs(d) < 1e7)
        {
            if (d == 0 && double.IsNegative(d))
            {
                return "-0.0";
            }
            return ((long)d).ToString(CultureInfo.InvariantCulture) + ".0";
        }
        return d.ToString("R", CultureInfo.InvariantCulture);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Rect a = MakeRect(1, 4, 3, 3);
        Rect b = MakeRect(0, 5, 4, 3);
        double result = RectangleIntersectionArea.IntersectionArea(a, b);
        Check(1, result == 6, "prompt example | Expected: 6, Got: " + JavaDouble(result));
        Check(2, RectangleIntersectionArea.IntersectionArea(b, a) == 6, "argument order does not matter");

        result = RectangleIntersectionArea.IntersectionArea(MakeRect(0, 2, 2, 2), MakeRect(5, 9, 1, 1));
        Check(3, result == 0, "far apart | Expected: 0, Got: " + JavaDouble(result));

        result = RectangleIntersectionArea.IntersectionArea(MakeRect(0, 2, 2, 2), MakeRect(2, 2, 2, 2));
        Check(4, result == 0, "sharing only an edge | Expected: 0, Got: " + JavaDouble(result));

        result = RectangleIntersectionArea.IntersectionArea(MakeRect(0, 2, 2, 2), MakeRect(2, 4, 2, 2));
        Check(5, result == 0, "touching at a corner | Expected: 0, Got: " + JavaDouble(result));

        result = RectangleIntersectionArea.IntersectionArea(MakeRect(0, 10, 10, 10), MakeRect(2, 8, 3, 2));
        Check(6, result == 6, "one fully inside the other: area of the inner one | Expected: 6, Got: " + JavaDouble(result));

        result = RectangleIntersectionArea.IntersectionArea(MakeRect(3, 3, 4, 2), MakeRect(3, 3, 4, 2));
        Check(7, result == 8, "identical rectangles | Expected: 8, Got: " + JavaDouble(result));

        result = RectangleIntersectionArea.IntersectionArea(MakeRect(0, 1.5, 2.5, 1.5), MakeRect(1, 2, 3, 1));
        Check(8, Math.Abs(result - 0.75) < 1e-9, "non-integer sizes | Expected: 0.75, Got: " + JavaDouble(result));

        bool threw = false;
        try
        {
            RectangleIntersectionArea.IntersectionArea(MakeRect(0, 0, -1, 2), a);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(9, threw, "negative width raises IllegalArgumentException");

        JavaRandom rng = new JavaRandom(3);
        int mismatches = 0;
        for (int round = 0; round < 500; round++)
        {
            Rect r1 = MakeRect(rng.NextInt(9) - 4, rng.NextInt(9) - 4, rng.NextInt(6), rng.NextInt(6));
            Rect r2 = MakeRect(rng.NextInt(9) - 4, rng.NextInt(9) - 4, rng.NextInt(6), rng.NextInt(6));
            if (RectangleIntersectionArea.IntersectionArea(r1, r2) != RectangleIntersectionArea.IntersectionAreaByCells(r1, r2))
            {
                mismatches++;
            }
        }
        Check(10, mismatches == 0, "500 seeded random integer pairs match the unit-cell count | Mismatches: " + mismatches);

        threw = false;
        try
        {
            RectangleIntersectionArea.IntersectionArea(MakeRect(0, 0, double.NaN, 2), a);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(11, threw, "a NaN dimension raises IllegalArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
