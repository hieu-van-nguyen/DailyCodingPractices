/*
 * This problem was asked by VMware.
 *
 * The skyline of a city is composed of several buildings of various widths
 * and heights, possibly overlapping one another when viewed from a distance.
 * We can represent the buildings using an array of (left, right, height)
 * tuples, which tell us where on an imaginary x-axis a building begins and
 * ends, and how tall it is. The skyline itself can be described by a list of
 * (x, height) tuples, giving the locations at which the height visible to a
 * distant observer changes, and each new height.
 *
 * Given an array of buildings as described above, create a function that
 * returns the skyline.
 *
 * For example, suppose the input consists of the buildings [(0, 15, 3), (4,
 * 11, 5), (19, 23, 4)]. In aggregate, these buildings would create a skyline
 * that looks like the one below.
 *
 *      ______
 *     |      |        ___
 *  ___|      |___    |   |
 * |   |   B  |   |   | C |
 * | A |      | A |   |   |
 * |   |      |   |   |   |
 * ------------------------
 *
 * As a result, your function should return [(0, 3), (4, 5), (11, 3), (15, 0),
 * (19, 4), (23, 0)]
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_heap_Skyline;

public static class Skyline
{
    /// <summary>
    /// Sweep line from left to right over the x coordinates where something can change (every building's left and
    /// right edge), keeping a max-heap of the buildings that have started. At each x:
    /// (1) add every building starting at or before x;
    /// (2) discard buildings from the top of the heap that have already ended (right &lt;= x). Buildings buried below
    /// the top are removed lazily, only when they surface;
    /// (3) the visible height is the top of the heap, or 0 if it is empty.
    /// Emit {x, height} whenever the height differs from the previous one, so equal heights next to each other
    /// (even from different buildings) do not produce a spurious point. The skyline starts at ground level and
    /// always ends with a point at height 0.
    ///
    /// Buildings are {left, right, height} triples spanning [left, right) with left &lt; right and height &gt; 0
    /// (otherwise ArgumentException; a NaN is rejected too); coordinates and heights are doubles, so
    /// integer and floating-point inputs both work. The input is not modified.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static List<double[]> GetSkyline(double[][] buildings)
    {
        foreach (double[] building in buildings)
        {
            if (!(building[0] < building[1]) || !(building[2] > 0))
            {
                throw new ArgumentException("invalid building [" + string.Join(", ", building.Select(DoubleText)) + "]");
            }
        }

        // OrderBy/ThenBy are stable and leave the input array untouched.
        double[][] ordered = buildings.OrderBy(bd => bd[0]).ThenBy(bd => bd[1]).ThenBy(bd => bd[2]).ToArray();
        SortedSet<double> xs = new SortedSet<double>();
        foreach (double[] building in ordered)
        {
            xs.Add(building[0] + 0.0);           // + 0.0 turns -0.0 into 0.0 so both zeros are one coordinate
            xs.Add(building[1] + 0.0);
        }

        List<double[]> skyline = new List<double[]>();
        // Tallest first; among equal heights the one ending first (priority is {-height, right}).
        PriorityQueue<double[], (double, double)> heap = new PriorityQueue<double[], (double, double)>();
        int index = 0;
        double previous = 0;
        foreach (double x in xs)
        {
            while (index < ordered.Length && ordered[index][0] <= x)
            {
                heap.Enqueue(ordered[index], (-ordered[index][2], ordered[index][1]));
                index++;
            }
            while (heap.Count > 0 && heap.Peek()[1] <= x)
            {
                heap.Dequeue();
            }
            double current = heap.Count == 0 ? 0 : heap.Peek()[2];
            if (current != previous)
            {
                skyline.Add(new double[] { x, current });
                previous = current;
            }
        }
        return skyline;
    }

    /// <summary>
    /// Independent oracle for integer coordinates: compute the visible height of every unit column directly, then
    /// list the columns where it changes.
    /// </summary>
    public static List<double[]> GetSkylineByColumns(double[][] buildings)
    {
        List<double[]> skyline = new List<double[]>();
        if (buildings.Length == 0)
        {
            return skyline;
        }
        long low = long.MaxValue;
        long high = long.MinValue;
        foreach (double[] building in buildings)
        {
            low = Math.Min(low, (long)building[0]);
            high = Math.Max(high, (long)building[1]);
        }
        double previous = 0;
        for (long x = low; x <= high; x++)
        {
            double current = 0;
            foreach (double[] building in buildings)
            {
                if (building[0] <= x && x < building[1])
                {
                    current = Math.Max(current, building[2]);
                }
            }
            if (current != previous)
            {
                skyline.Add(new double[] { x, current });
                previous = current;
            }
        }
        return skyline;
    }

    /// <summary>Java style Double.toString for the small values used in messages (1.0, 1.5, NaN).</summary>
    internal static string DoubleText(double v)
    {
        if (double.IsNaN(v))
        {
            return "NaN";
        }
        string text = v.ToString("R", CultureInfo.InvariantCulture);
        return text.Contains('.') || text.Contains('E') || double.IsInfinity(v) ? text : text + ".0";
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

    private static bool SameLists(IReadOnlyList<double[]> actual, IReadOnlyList<double[]> expected)
    {
        if (actual.Count != expected.Count)
        {
            return false;
        }
        for (int i = 0; i < actual.Count; i++)
        {
            if (!actual[i].SequenceEqual(expected[i]))
            {
                return false;
            }
        }
        return true;
    }

    private static string Show(IReadOnlyList<double[]> points)
    {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < points.Count; i++)
        {
            if (i > 0)
            {
                sb.Append(", ");
            }
            sb.Append(Fmt(points[i][0])).Append(" -> ").Append(Fmt(points[i][1]));
        }
        return sb.Append(']').ToString();
    }

    private static string Fmt(double v)
    {
        return v == Math.Round(v) ? ((long)v).ToString(CultureInfo.InvariantCulture) : v.ToString("R", CultureInfo.InvariantCulture);
    }

    private static double[][] Buildings(params double[] values)
    {
        double[][] result = new double[values.Length / 3][];
        for (int i = 0; i < result.Length; i++)
        {
            result[i] = new double[] { values[3 * i], values[3 * i + 1], values[3 * i + 2] };
        }
        return result;
    }

    private static double[][] Points(params double[] values)
    {
        double[][] result = new double[values.Length / 2][];
        for (int i = 0; i < result.Length; i++)
        {
            result[i] = new double[] { values[2 * i], values[2 * i + 1] };
        }
        return result;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        double[][] promptBuildings = Buildings(0, 15, 3, 4, 11, 5, 19, 23, 4);
        double[][] promptExpected = Points(0, 3, 4, 5, 11, 3, 15, 0, 19, 4, 23, 0);
        List<double[]> result = Skyline.GetSkyline(promptBuildings);
        Check(1, SameLists(result, promptExpected), "prompt example | Expected: " + Show(promptExpected)
                + ", Got: " + Show(result));

        (string Name, double[][] Input, double[][] Expected)[] testCases =
        {
            ("no buildings", Buildings(), Points()),
            ("one building", Buildings(2, 9, 6), Points(2, 6, 9, 0)),
            ("touching buildings of equal height merge", Buildings(0, 3, 5, 3, 6, 5), Points(0, 5, 6, 0)),
            ("touching buildings of different height", Buildings(0, 3, 5, 3, 6, 2), Points(0, 5, 3, 2, 6, 0)),
            ("same start, different heights", Buildings(0, 4, 2, 0, 4, 7), Points(0, 7, 4, 0)),
            ("a tall building hides a short one entirely", Buildings(0, 10, 9, 2, 5, 3), Points(0, 9, 10, 0)),
            ("overlapping with the shorter one ending later", Buildings(0, 6, 4, 2, 9, 2), Points(0, 4, 6, 2, 9, 0)),
            ("tall building ends exactly where a short one starts", Buildings(0, 5, 8, 5, 9, 1), Points(0, 8, 5, 1, 9, 0)),
            ("gap between buildings", Buildings(0, 2, 3, 5, 7, 3), Points(0, 3, 2, 0, 5, 3, 7, 0)),
            ("a short building outlasts a tall one inside it", Buildings(0, 8, 2, 3, 5, 6), Points(0, 2, 3, 6, 5, 2, 8, 0)),
            ("floating-point coordinates", Buildings(0.5, 2.5, 1, 1.5, 3.5, 2), Points(0.5, 1, 1.5, 2, 3.5, 0)),
            ("unsorted input", Buildings(19, 23, 4, 4, 11, 5, 0, 15, 3), promptExpected),
        };
        int number = 1;
        foreach (var testCase in testCases)
        {
            number++;
            result = Skyline.GetSkyline(testCase.Input);
            Check(number, SameLists(result, testCase.Expected), testCase.Name + " | Expected: "
                    + Show(testCase.Expected) + ", Got: " + Show(result));
        }

        number++;
        List<string> errors = new List<string>();
        double[][] invalid =
        {
            new double[] { 3, 3, 5 }, new double[] { 4, 2, 5 }, new double[] { 0, 5, 0 }, new double[] { 0, 5, -1 },
            new double[] { 0, 5, double.NaN }, new double[] { double.NaN, 5, 1 },
        };
        foreach (double[] badBuilding in invalid)
        {
            try
            {
                Skyline.GetSkyline(new double[][] { badBuilding });
                errors.Add("[" + string.Join(", ", badBuilding.Select(Skyline.DoubleText)) + "]");
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, errors.Count == 0, "empty or inverted spans and non-positive (or NaN) heights raise "
                + "ArgumentException | Accepted: [" + string.Join(", ", errors) + "]");

        number++;
        double[][] original = Buildings(0, 15, 3, 4, 11, 5);
        double[][] snapshot = { (double[])original[0].Clone(), (double[])original[1].Clone() };
        Skyline.GetSkyline(original);
        Check(number, SameLists(original, snapshot), "the input array is not modified");

        number++;
        JavaRandom rng = new JavaRandom(108);
        int bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            double[][] data = new double[rng.NextInt(9)][];
            for (int i = 0; i < data.Length; i++)
            {
                int left = rng.NextInt(13);
                data[i] = new double[] { left, left + 1 + rng.NextInt(8), 1 + rng.NextInt(6) };
            }
            List<double[]> fast = Skyline.GetSkyline(data);
            List<double[]> slow = Skyline.GetSkylineByColumns(data);
            if (!SameLists(fast, slow))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "1000 seeded random city blocks match the column-by-column oracle | Mismatches: " + bad);

        number++;
        double[][] big = new double[20_000][];
        for (int i = 0; i < big.Length; i++)
        {
            big[i] = new double[] { i, i + 5, (i * 7919) % 100 + 1 };
        }
        result = Skyline.GetSkyline(big);
        bool ok = result[result.Count - 1][1] == 0;
        for (int i = 0; i + 1 < result.Count; i++)
        {
            ok &= result[i][1] != result[i + 1][1] && result[i][0] < result[i + 1][0];
        }
        Check(number, ok, "20000 overlapping buildings: x strictly increasing, consecutive heights differ, ends at "
                + "ground level");

        return failures > 0 ? 1 : 0;
    }
}
