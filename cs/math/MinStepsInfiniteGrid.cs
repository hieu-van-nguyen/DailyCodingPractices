/*
 * This problem was asked by Google.
 *
 * You are in an infinite 2D grid where you can move in any of the 8
 * directions:
 *
 * (x,y) to
 *    (x+1, y),
 *    (x - 1, y),
 *    (x, y+1),
 *    (x, y-1),
 *    (x-1, y-1),
 *    (x+1,y+1),
 *    (x-1,y+1),
 *    (x+1,y-1)
 *
 * You are given a sequence of points and the order in which you need to
 * cover the points. Give the minimum number of steps in which you can
 * achieve it. You start from the first point.
 *
 * Example:
 *
 * Input: [(0, 0), (1, 1), (1, 2)]
 * Output: 2
 *
 * It takes 1 step to move from (0, 0) to (1, 1). It takes one more step to
 * move from (1, 1) to (1, 2).
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_math_MinStepsInfiniteGrid;

public static class MinStepsInfiniteGrid
{
    /// <summary>
    /// With diagonal moves allowed, the fewest steps between two points is their Chebyshev distance,
    /// max(|dx|, |dy|): move diagonally to cancel the smaller offset while also closing part of the larger one,
    /// then go straight for the remainder. Since the visiting order is fixed and the grid is infinite (no
    /// obstacles), the answer is the sum of that distance over each consecutive pair. Fewer than two points need
    /// no steps. Each point is an {x, y} pair (otherwise <see cref="ArgumentException"/>); coordinate
    /// differences are computed in long, and the total uses a checked addition (the equivalent of
    /// Java's Math.addExact) so it cannot silently overflow.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static long MinSteps(int[][] points)
    {
        long total = 0;
        foreach (int[] point in points)
        {
            if (point == null || point.Length != 2)
            {
                throw new ArgumentException("each point must be an {x, y} pair");
            }
        }
        for (int i = 1; i < points.Length; i++)
        {
            long dx = Math.Abs((long)points[i][0] - points[i - 1][0]);
            long dy = Math.Abs((long)points[i][1] - points[i - 1][1]);
            total = checked(total + Math.Max(dx, dy));
        }
        return total;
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

    private static string DeepToString(int[][] points)
    {
        return "[" + string.Join(", ", points.Select(p => "[" + string.Join(", ", p) + "]")) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][][] inputs = new int[][][]
        {
            new int[][] { new int[] { 0, 0 }, new int[] { 1, 1 }, new int[] { 1, 2 } },
            new int[][] { },
            new int[][] { new int[] { 3, 4 } },
            new int[][] { new int[] { 0, 0 }, new int[] { 0, 0 } },                       // repeated point costs nothing
            new int[][] { new int[] { 0, 0 }, new int[] { 3, 3 } },                       // pure diagonal
            new int[][] { new int[] { 0, 0 }, new int[] { 5, 2 } },                       // diagonal then straight
            new int[][] { new int[] { 0, 0 }, new int[] { -4, 7 } },                      // negative coordinates
            new int[][] { new int[] { 0, 0 }, new int[] { 2, 1 }, new int[] { -1, -3 }, new int[] { 0, 0 } },     // revisiting the start
        };
        long[] expecteds = new long[] { 2, 0, 0, 0, 3, 5, 7, 2 + 4 + 3 };

        for (int i = 0; i < inputs.Length; i++)
        {
            long result = MinStepsInfiniteGrid.MinSteps(inputs[i]);
            Check(i + 1, result == expecteds[i], "points=" + DeepToString(inputs[i]) + " | Expected: "
                    + expecteds[i] + ", Got: " + result);
        }

        return failures > 0 ? 1 : 0;
    }
}
