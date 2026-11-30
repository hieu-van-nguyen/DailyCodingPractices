/*
 * This problem was asked by Google.
 *
 * You are given an array of arrays of integers, where each array
 * corresponds to a row in a triangle of numbers. For example,
 * [[1], [2, 3], [1, 5, 1]] represents the triangle:
 *
 *   1
 *  2 3
 * 1 5 1
 *
 * We define a path in the triangle to start at the top and go down one row
 * at a time to an adjacent value, eventually ending with an entry on the
 * bottom row. For example, 1 -> 3 -> 5. The weight of the path is the sum
 * of the entries.
 *
 * Write a program that returns the weight of the maximum weight path
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_TriangleMaxPath;

public static class TriangleMaxPath
{
    /// <summary>
    /// Bottom-up DP. From entry j of a row you may step to entry j or j + 1 of the row below, so the best weight
    /// starting at (row, j) is its value plus the larger of the two best weights below. Fold the triangle upward
    /// one row at a time, keeping only one row of running bests; the single value left at the top is the answer.
    /// Negative entries are fine. The input is not modified, and an empty triangle weighs 0. Row r is expected to
    /// hold r + 1 entries (a shorter row raises IndexOutOfRangeException). Sums use long (an overflow beyond
    /// the long range is not detected).
    ///
    /// Time Complexity: O(n) for n total entries
    /// Space Complexity: O(r) for r rows
    /// </summary>
    public static long MaxPathWeight(int[][] triangle)
    {
        if (triangle.Length == 0)
        {
            return 0;
        }
        int[] last = triangle[triangle.Length - 1];
        long[] best = new long[last.Length];
        for (int j = 0; j < last.Length; j++)
        {
            best[j] = last[j];
        }
        for (int r = triangle.Length - 2; r >= 0; r--)
        {
            int[] row = triangle[r];
            long[] next = new long[row.Length];
            for (int j = 0; j < row.Length; j++)
            {
                next[j] = row[j] + Math.Max(best[j], best[j + 1]);
            }
            best = next;
        }
        return best[0];
    }

    /// <summary>Independent oracle: enumerate every top-to-bottom path.</summary>
    public static long MaxPathWeightBruteForce(int[][] triangle)
    {
        if (triangle.Length == 0)
        {
            return 0;
        }
        return Walk(triangle, 0, 0);
    }

    private static long Walk(int[][] triangle, int row, int col)
    {
        long value = triangle[row][col];
        if (row == triangle.Length - 1)
        {
            return value;
        }
        return value + Math.Max(Walk(triangle, row + 1, col), Walk(triangle, row + 1, col + 1));
    }
}

/// <summary>Exact port of java.util.Random's 48-bit LCG (only the pieces the tests need).</summary>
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

    // Java's List.toString: [a, b, c].
    internal static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    // Java's Arrays.deepToString for a jagged int array: [[1], [2, 3]].
    internal static string DeepToString(int[][] rows)
    {
        return "[" + string.Join(", ", rows.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    // Java's Arrays.deepEquals for a jagged int array.
    internal static bool DeepEquals(int[][] a, int[][] b)
    {
        if (a.Length != b.Length)
        {
            return false;
        }
        for (int k = 0; k < a.Length; k++)
        {
            if (!a[k].SequenceEqual(b[k]))
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][][] triangles =
        {
            new[] { new[] { 1 }, new[] { 2, 3 }, new[] { 1, 5, 1 } },                      // 1 -> 3 -> 5
            new int[0][],
            new[] { new[] { 7 } },
            new[] { new[] { -1 }, new[] { -2, -3 } },                                      // all negative: least bad path
            new[] { new[] { 3 }, new[] { 7, 4 }, new[] { 2, 4, 6 }, new[] { 8, 5, 9, 3 } },  // 3 + 7 + 4 + 9
            new[] { new[] { 1 }, new[] { 1, 1 }, new[] { 1, 1, 1 } },
            new[] { new[] { 5 }, new[] { -10, 1 }, new[] { -10, -10, 2 } },                // 5 + 1 + 2, greedy right works here
            new[] { new[] { 1 }, new[] { 10, 2 }, new[] { 1, 1, 100 } },                   // greedy would take 10; the right branch wins via 100
        };
        long[] expecteds = { 9, 0, 7, -3, 23, 3, 8, 103 };
        int number = 0;
        for (int i = 0; i < triangles.Length; i++)
        {
            number++;
            int[][] snapshot = new int[triangles[i].Length][];
            for (int r = 0; r < snapshot.Length; r++)
            {
                snapshot[r] = (int[])triangles[i][r].Clone();
            }
            long result = TriangleMaxPath.MaxPathWeight(triangles[i]);
            bool ok = result == expecteds[i] && DeepEquals(triangles[i], snapshot);
            Check(number, ok, DeepToString(triangles[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        JavaRandom rng = new JavaRandom(31);
        List<string> bad = new List<string>();
        for (int round = 0; round < 300; round++)
        {
            int[][] triangle = new int[rng.NextInt(8)][];
            for (int r = 0; r < triangle.Length; r++)
            {
                triangle[r] = new int[r + 1];
                for (int c = 0; c <= r; c++)
                {
                    triangle[r][c] = rng.NextInt(19) - 9;
                }
            }
            if (TriangleMaxPath.MaxPathWeight(triangle) != TriangleMaxPath.MaxPathWeightBruteForce(triangle))
            {
                bad.Add(DeepToString(triangle));
            }
        }
        Check(number, bad.Count == 0, "300 seeded random triangles match the path-enumeration oracle | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(1, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
