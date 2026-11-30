/*
 * This problem was asked by Google.
 *
 * You are given given a list of rectangles represented by min and max x-
 * and y-coordinates. Compute whether or not a pair of rectangles overlap
 * each other. If one rectangle completely covers another, it is considered
 * overlapping.
 *
 * For example, given the following rectangles:
 *
 * {
 *     "top_left": (1, 4),
 *     "dimensions": (3, 3) # width, height
 * },
 * {
 *     "top_left": (-1, 3),
 *     "dimensions": (2, 1)
 * },
 * {
 *     "top_left": (0, 5),
 *     "dimensions": (4, 3)
 * }
 *
 * return true as the first and third rectangle overlap each other
 *
 * (In C# a rectangle is `new Rect(x, y, width, height)`, where (x, y) is the top_left corner.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_geometry_RectanglesOverlap;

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

public static class RectanglesOverlap
{
    /// <summary>{left, bottom, right, top}; y grows upward, so height extends *down* from the top-left corner.</summary>
    internal static double[] Bounds(Rect rect)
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

    /// <summary>True if the two {left, bottom, right, top} boxes share positive area.</summary>
    private static bool Overlap(double[] a, double[] b)
    {
        return Math.Min(a[2], b[2]) - Math.Max(a[0], b[0]) > 0
            && Math.Min(a[3], b[3]) - Math.Max(a[1], b[1]) > 0;
    }

    /// <summary>
    /// Every pair (i, j), i &lt; j, of rectangles that overlap, as int[]{i, j}. Checks all pairs directly.
    ///
    /// Overlap means a region of positive area in common, which includes one rectangle covering another.
    /// Rectangles that merely touch along an edge or corner (such as the prompt's first and second rectangles,
    /// which meet at x = 1) do not overlap, and rectangles with zero width or height can't overlap anything.
    ///
    /// Time Complexity: O(n^2)
    /// Space Complexity: O(k) for k overlapping pairs
    /// </summary>
    public static List<int[]> OverlappingPairs(List<Rect> rects)
    {
        List<double[]> boxes = new List<double[]>();
        foreach (Rect r in rects)
        {
            boxes.Add(Bounds(r));
        }
        List<int[]> pairs = new List<int[]>();
        for (int i = 0; i < boxes.Count; i++)
        {
            for (int j = i + 1; j < boxes.Count; j++)
            {
                if (Overlap(boxes[i], boxes[j]))
                {
                    pairs.Add(new[] { i, j });
                }
            }
        }
        return pairs;
    }

    private sealed record Entry(double[] Box, int Index);

    /// <summary>
    /// Returns indices {i, j}, i &lt; j, of some overlapping pair, or null.
    ///
    /// Sweep over x: process rectangles by increasing left edge and keep an active list of those whose
    /// right edge is still beyond the current left edge. Anything else can't reach the current rectangle, so only
    /// active rectangles need a y-range comparison, and the first hit ends the search. Worst case (everything
    /// active, nothing overlapping in y) is still O(n^2), but typical inputs prune heavily.
    ///
    /// Time Complexity: O(n log n) to sort, plus O(n * active)
    /// Space Complexity: O(n)
    /// </summary>
    public static int[]? FindOverlappingPair(List<Rect> rects)
    {
        List<Entry> unsorted = new List<Entry>();
        for (int i = 0; i < rects.Count; i++)
        {
            double[] box = Bounds(rects[i]);
            if (box[2] > box[0] && box[3] > box[1])          // skip zero-area
            {
                unsorted.Add(new Entry(box, i));
            }
        }
        // OrderBy is a stable sort, like Java's List.sort.
        List<Entry> boxes = unsorted.OrderBy(item => item.Box[0]).ToList();

        List<Entry> active = new List<Entry>();
        foreach (Entry entry in boxes)
        {
            List<Entry> stillActive = new List<Entry>();
            foreach (Entry e in active)
            {
                if (e.Box[2] > entry.Box[0])
                {
                    stillActive.Add(e);
                }
            }
            active = stillActive;
            foreach (Entry other in active)
            {
                if (Overlap(entry.Box, other.Box))
                {
                    return new[] { Math.Min(entry.Index, other.Index), Math.Max(entry.Index, other.Index) };
                }
            }
            active.Add(entry);
        }
        return null;
    }

    public static bool HasOverlap(List<Rect> rects)
    {
        return FindOverlappingPair(rects) != null;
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

    private static string Show(List<int[]> pairs)
    {
        StringBuilder sb = new StringBuilder("[");
        foreach (int[] p in pairs)
        {
            sb.Append(sb.Length > 1 ? ", " : "").Append("(").Append(p[0]).Append(", ").Append(p[1]).Append(")");
        }
        return sb.Append("]").ToString();
    }

    private static HashSet<long> Cells(Rect r)
    {
        double[] box = RectanglesOverlap.Bounds(r);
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

    private static bool CellsIntersect(Rect r1, Rect r2)
    {
        HashSet<long> other = Cells(r2);
        foreach (long cell in Cells(r1))
        {
            if (other.Contains(cell))
            {
                return true;
            }
        }
        return false;
    }

    private static bool SamePair(int[] a, params int[] b)
    {
        return a.SequenceEqual(b);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<Rect> prompt = new List<Rect> { MakeRect(1, 4, 3, 3), MakeRect(-1, 3, 2, 1), MakeRect(0, 5, 4, 3) };
        Check(1, RectanglesOverlap.HasOverlap(prompt), "prompt example | Expected: true");

        // Hand-checked: rect 1 spans x[1,4] y[1,4]; rect 2 x[-1,1] y[2,3];
        // rect 3 x[0,4] y[2,5]. Rects 1 and 3 overlap, and so do 2 and 3
        // (x[0,1] by y[2,3]); 1 and 2 only touch along x = 1.
        List<int[]> pairs = RectanglesOverlap.OverlappingPairs(prompt);
        Check(2, pairs.Count == 2 && SamePair(pairs[0], 0, 2) && SamePair(pairs[1], 1, 2),
            "all overlapping pairs | Expected: [(0, 2), (1, 2)], Got: " + Show(pairs));

        int[]? pair = RectanglesOverlap.FindOverlappingPair(prompt);
        string pairText = pair == null ? "null" : "[" + string.Join(", ", pair) + "]";
        Check(3, pair != null && (SamePair(pair, 0, 2) || SamePair(pair, 1, 2)),
            "the sweep returns a genuinely overlapping pair | Got: " + pairText);

        Check(4, !RectanglesOverlap.HasOverlap(prompt.GetRange(0, 2)), "rectangles that only touch do not overlap | Expected: false");
        Check(5, RectanglesOverlap.HasOverlap(new List<Rect> { MakeRect(0, 10, 10, 10), MakeRect(2, 8, 3, 2) }),
            "one completely covers another | Expected: true");
        Check(6, !RectanglesOverlap.HasOverlap(new List<Rect> { MakeRect(0, 2, 2, 2), MakeRect(5, 9, 1, 1) }),
            "far apart | Expected: false");
        Check(7, !RectanglesOverlap.HasOverlap(new List<Rect>()) && !RectanglesOverlap.HasOverlap(new List<Rect> { MakeRect(0, 1, 1, 1) }),
            "fewer than two rectangles | Expected: false");
        Check(8, !RectanglesOverlap.HasOverlap(new List<Rect> { MakeRect(0, 5, 5, 5), MakeRect(2, 3, 0, 2) }),
            "a zero-width rectangle has no area to overlap | Expected: false");

        // x ranges overlap but y ranges don't: the sweep must still check y.
        Check(9, !RectanglesOverlap.HasOverlap(new List<Rect> { MakeRect(0, 2, 5, 2), MakeRect(1, 10, 5, 2) }),
            "x ranges overlap, y ranges do not | Expected: false");

        JavaRandom rng = new JavaRandom(21);
        int mismatches = 0;
        for (int round = 0; round < 500; round++)
        {
            List<Rect> rects = new List<Rect>();
            int count = rng.NextInt(6);
            for (int i = 0; i < count; i++)
            {
                rects.Add(MakeRect(rng.NextInt(7) - 3, rng.NextInt(7) - 3, rng.NextInt(5), rng.NextInt(5)));
            }
            bool expected = false;
            for (int i = 0; i < rects.Count; i++)
            {
                for (int j = i + 1; j < rects.Count; j++)
                {
                    expected |= CellsIntersect(rects[i], rects[j]);
                }
            }
            int[]? found = RectanglesOverlap.FindOverlappingPair(rects);
            bool validPair = found == null || (found[0] < found[1] && CellsIntersect(rects[found[0]], rects[found[1]]));
            if ((found != null) != expected || !validPair)
            {
                mismatches++;
            }
        }
        Check(10, mismatches == 0,
            "500 seeded random sets match a unit-cell oracle, and any returned pair truly overlaps | Mismatches: " + mismatches);

        bool threw = false;
        try
        {
            RectanglesOverlap.HasOverlap(new List<Rect> { MakeRect(0, 0, -1, 1), MakeRect(0, 0, 1, 1) });
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(11, threw, "negative dimensions raise IllegalArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
