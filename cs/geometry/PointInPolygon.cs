/*
 * This problem was asked by Nvidia.
 *
 * You are given a list of N points (x1, y1), (x2, y2), ..., (xN, yN)
 * representing a polygon. You can assume these points are given in order;
 * that is, you can construct the polygon by connecting point 1 to point 2,
 * point 2 to point 3, and so on, finally looping around to connect point N
 * to point 1.
 *
 * Determine if a new point p lies inside this polygon. (If p is on the
 * boundary of the polygon, you should return False)
 *
 * (In C# a point is a double[] {x, y} and a polygon is a double[][] of such points; "False" is false.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_geometry_PointInPolygon;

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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }
}

public static class PointInPolygon
{
    /// <summary>
    /// Ray casting. Shoot a horizontal ray from p towards +x and count the polygon edges it crosses; an odd count
    /// means inside. Two details make it robust:
    /// - Half-open rule: an edge counts only when exactly one of its ends is strictly above the ray's height
    ///   ((a.y &gt; p.y) != (b.y &gt; p.y)). A vertex lying exactly on the ray is then counted once or twice
    ///   consistently, and horizontal edges are never counted.
    /// - Exact arithmetic: "is the crossing to the right of p?" is decided by the sign of a cross product, with
    ///   no division. Python used exact ints/Fractions; here every double is converted exactly to a BigInteger
    ///   (the double's value times 2^1074, which is an integer for every finite double) and all products and
    ///   differences are exact, so the answers are exact for any finite double coordinates (no rounding in the
    ///   cross product). Every cross product carries the same constant positive scale factor, so signs and
    ///   comparisons are unaffected.
    /// The boundary is checked first and returns false, as the prompt asks (vertices and edge points are on the
    /// boundary).
    ///
    /// The polygon may be concave and given clockwise or counter-clockwise. At least 3 points are required
    /// (ArgumentException otherwise, as is any non-finite coordinate).
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n) for the exact copies of the coordinates (O(1) beyond that)
    /// </summary>
    public static bool PointStrictlyInside(double[][] polygon, double[] p)
    {
        if (polygon.Length < 3)
        {
            throw new ArgumentException("a polygon needs at least 3 points");
        }
        BigInteger[][] poly = Exact(polygon);
        BigInteger[] pt = Exact(p);
        int n = poly.Length;

        for (int i = 0; i < n; i++)
        {
            if (OnSegment(poly[i], poly[(i + 1) % n], pt))
            {
                return false;
            }
        }

        bool inside = false;
        for (int i = 0; i < n; i++)
        {
            BigInteger[] a = poly[i];
            BigInteger[] b = poly[(i + 1) % n];
            bool aAbove = a[1].CompareTo(pt[1]) > 0;
            bool bAbove = b[1].CompareTo(pt[1]) > 0;
            if (aAbove != bAbove)
            {
                BigInteger cross = (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]);
                bool crossPositive = cross.Sign > 0;
                bool goesUp = b[1].CompareTo(a[1]) > 0;
                if (crossPositive == goesUp)            // the crossing lies to the right of p
                {
                    inside = !inside;
                }
            }
        }
        return inside;
    }

    private static bool OnSegment(BigInteger[] a, BigInteger[] b, BigInteger[] p)
    {
        BigInteger cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        if (cross.Sign != 0)
        {
            return false;                                // not on the line through a and b
        }
        return BigInteger.Min(a[0], b[0]).CompareTo(p[0]) <= 0 && p[0].CompareTo(BigInteger.Max(a[0], b[0])) <= 0
            && BigInteger.Min(a[1], b[1]).CompareTo(p[1]) <= 0 && p[1].CompareTo(BigInteger.Max(a[1], b[1])) <= 0;
    }

    /// <summary>
    /// Independent oracle: the winding number (Sunday's version). Walk the edges and add +1 for each upward edge
    /// with p on its left, -1 for each downward edge with p on its right; a non-zero total is inside. Boundary
    /// points are screened out the same way as above.
    /// </summary>
    public static bool WindingNumberInside(double[][] polygon, double[] p)
    {
        BigInteger[][] poly = Exact(polygon);
        BigInteger[] pt = Exact(p);
        int n = poly.Length;
        for (int i = 0; i < n; i++)
        {
            if (OnSegment(poly[i], poly[(i + 1) % n], pt))
            {
                return false;
            }
        }
        int winding = 0;
        for (int i = 0; i < n; i++)
        {
            BigInteger[] a = poly[i];
            BigInteger[] b = poly[(i + 1) % n];
            BigInteger side = (b[0] - a[0]) * (pt[1] - a[1]) - (pt[0] - a[0]) * (b[1] - a[1]);
            if (a[1].CompareTo(pt[1]) <= 0 && pt[1].CompareTo(b[1]) < 0 && side.Sign > 0)
            {
                winding++;
            }
            else if (b[1].CompareTo(pt[1]) <= 0 && pt[1].CompareTo(a[1]) < 0 && side.Sign < 0)
            {
                winding--;
            }
        }
        return winding != 0;
    }

    private static BigInteger[][] Exact(double[][] points)
    {
        BigInteger[][] result = new BigInteger[points.Length][];
        for (int i = 0; i < points.Length; i++)
        {
            result[i] = Exact(points[i]);
        }
        return result;
    }

    private static BigInteger[] Exact(double[] point)
    {
        if (point.Length != 2)
        {
            throw new ArgumentException("a point needs exactly two coordinates");
        }
        BigInteger[] result = new BigInteger[2];
        for (int i = 0; i < 2; i++)
        {
            if (double.IsNaN(point[i]) || double.IsInfinity(point[i]))
            {
                throw new ArgumentException("coordinates must be finite numbers");
            }
            result[i] = ExactValue(point[i]);
        }
        return result;
    }

    /// <summary>The exact value of a finite double times 2^1074 (always an integer), standing in for Java's BigDecimal(double).</summary>
    private static BigInteger ExactValue(double d)
    {
        long bits = BitConverter.DoubleToInt64Bits(d);
        bool negative = bits < 0;
        int exponent = (int)((bits >> 52) & 0x7FFL);
        long fraction = bits & ((1L << 52) - 1);
        long mantissa = exponent == 0 ? fraction : (fraction | (1L << 52));
        int shift = exponent == 0 ? 0 : exponent - 1;
        BigInteger value = new BigInteger(mantissa) << shift;
        return negative ? BigInteger.Negate(value) : value;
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

    private static string Bool(bool value)
    {
        return value ? "true" : "false";
    }

    /// <summary>Formats a double like Java's String.valueOf(double) for the values used here (1.0, 0.5, -1.0).</summary>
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

        double[][] square = new double[][] { new double[] { 0, 0 }, new double[] { 4, 0 }, new double[] { 4, 4 }, new double[] { 0, 4 } };
        // A concave "L": the notch is the square from (2, 2) to (4, 4).
        double[][] lShape = new double[][]
        {
            new double[] { 0, 0 }, new double[] { 4, 0 }, new double[] { 4, 2 },
            new double[] { 2, 2 }, new double[] { 2, 4 }, new double[] { 0, 4 },
        };
        double[][] reversedSquare = new double[][] { new double[] { 0, 4 }, new double[] { 4, 4 }, new double[] { 4, 0 }, new double[] { 0, 0 } };
        double[][] triangle = new double[][] { new double[] { 0, 0 }, new double[] { 6, 0 }, new double[] { 3, 6 } };
        double[][] unitSquare = new double[][] { new double[] { 0, 0 }, new double[] { 1, 0 }, new double[] { 1, 1 }, new double[] { 0, 1 } };

        string[] names =
        {
            "square: centre", "square: outside", "square: on an edge", "square: on the left edge", "square: on a vertex",
            "square: just inside a corner", "square: level with the top edge but outside",
            "square: below the polygon, ray misses",
            "L-shape: inside the vertical arm", "L-shape: inside the horizontal arm", "L-shape: in the notch, outside",
            "L-shape: ray runs along the notch's horizontal edge", "L-shape: on the inner corner",
            "L-shape: ray passes through vertices, outside to the left", "clockwise square: centre", "triangle: inside",
            "triangle: outside, same height as the apex", "rational coordinates",
        };
        double[][][] polygons = new double[][][]
        {
            square, square, square, square, square, square, square, square,
            lShape, lShape, lShape, lShape, lShape, lShape, reversedSquare, triangle, triangle, unitSquare,
        };
        double[][] points = new double[][]
        {
            new double[] { 2, 2 }, new double[] { 5, 2 }, new double[] { 4, 2 }, new double[] { 0, 3 }, new double[] { 0, 0 },
            new double[] { 1, 1 }, new double[] { 6, 4 }, new double[] { 2, -1 },
            new double[] { 1, 3 }, new double[] { 3, 1 }, new double[] { 3, 3 }, new double[] { 1, 2 }, new double[] { 2, 2 },
            new double[] { -1, 2 }, new double[] { 2, 2 }, new double[] { 3, 2 }, new double[] { 7, 6 }, new double[] { 0.5, 0.5 },
        };
        bool[] expected =
        {
            true, false, false, false, false, true, false, false,
            true, true, false, true, false, false, true, true, false, true,
        };

        int number = 0;
        for (int i = 0; i < names.Length; i++)
        {
            number++;
            bool result = PointInPolygon.PointStrictlyInside(polygons[i], points[i]);
            Check(number, result == expected[i],
                names[i] + " (" + JavaDouble(points[i][0]) + ", " + JavaDouble(points[i][1]) + ") | Expected: "
                + Bool(expected[i]) + ", Got: " + Bool(result));
        }

        number++;
        bool threw = false;
        try
        {
            PointInPolygon.PointStrictlyInside(new double[][] { new double[] { 0, 0 }, new double[] { 1, 1 } }, new double[] { 0, 0 });
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(number, threw, "fewer than 3 points raises IllegalArgumentException");

        number++;
        JavaRandom rng = new JavaRandom(55);
        int bad = 0;
        int insideSeen = 0;
        int outsideSeen = 0;
        for (int round = 0; round < 300; round++)
        {
            // A star-shaped (hence simple) polygon: points at increasing angles, random radii.
            int count = rng.NextInt(7) + 3;
            double[] angles = new double[count];
            for (int i = 0; i < count; i++)
            {
                angles[i] = rng.NextDouble() * 2 * Math.PI;
            }
            Array.Sort(angles);
            double[][] polygon = new double[count][];
            HashSet<string> distinct = new HashSet<string>();
            for (int i = 0; i < count; i++)
            {
                int r = rng.NextInt(8) + 2;
                // Java's Math.round rounds half up: floor(x + 0.5).
                polygon[i] = new double[] { Math.Floor(Math.Cos(angles[i]) * r + 0.5), Math.Floor(Math.Sin(angles[i]) * r + 0.5) };
                distinct.Add(JavaDouble(polygon[i][0]) + "," + JavaDouble(polygon[i][1]));
            }
            if (distinct.Count < 3)
            {
                continue;
            }
            for (int j = 0; j < 20; j++)
            {
                double[] point = new double[] { rng.NextInt(21) - 10, rng.NextInt(21) - 10 };
                bool result = PointInPolygon.PointStrictlyInside(polygon, point);
                if (result)
                {
                    insideSeen++;
                }
                else
                {
                    outsideSeen++;
                }
                if (result != PointInPolygon.WindingNumberInside(polygon, point))
                {
                    bad++;
                }
            }
        }
        bool ok = bad == 0 && insideSeen > 100 && outsideSeen > 100;
        Check(number, ok, "random polygons: ray casting equals the winding-number oracle (" + insideSeen + " inside, "
            + outsideSeen + " outside) | Bad: " + bad);

        number++;
        double big = 1e18;
        double[][] huge = new double[][] { new double[] { 0, 0 }, new double[] { big, 0 }, new double[] { big, big }, new double[] { 0, big } };
        bool hugeOk = PointInPolygon.PointStrictlyInside(huge, new double[] { big / 2, big / 2 })
            && !PointInPolygon.PointStrictlyInside(huge, new double[] { big, big / 2 })
            && !PointInPolygon.PointStrictlyInside(huge, new double[] { big + 128, big / 2 });
        // A long, nearly flat edge: (5e17, 0.5) lies exactly on it, (1, 0.9) is inside the sliver.
        double[][] sliver = new double[][] { new double[] { 0, 0 }, new double[] { big, 1 }, new double[] { 0, 1 } };
        hugeOk &= !PointInPolygon.PointStrictlyInside(sliver, new double[] { big / 2, 0.5 })
            && PointInPolygon.PointStrictlyInside(sliver, new double[] { 1, 0.9 });
        Check(number, hugeOk, "very large coordinates are handled exactly");

        number++;
        threw = false;
        try
        {
            PointInPolygon.PointStrictlyInside(square, new double[] { double.NaN, 1 });
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(number, threw, "a NaN coordinate raises IllegalArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
