/*
 * This problem was asked by Slack.
 *
 * You are given an N by M matrix of 0s and 1s. Starting from the top left
 * corner, how many ways are there to reach the bottom right corner?
 *
 * You can only move right and down. 0 represents an empty space while 1
 * represents a wall you cannot walk through.
 *
 * For example, given the following matrix:
 *
 * [[0, 0, 1],
 *  [0, 0, 1],
 *  [1, 0, 0]]
 *
 * Return two, as there are only two ways to get to the bottom right:
 *
 * - Right, down, down, right
 * - Down, right, down, right
 *
 * The top left corner and bottom right corner will always be 0
 *
 * (See UniquePaths.cs for the version with no walls.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_UniquePathsWithObstacles;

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

public static class UniquePathsWithObstacles
{
    /// <summary>
    /// ways[r][c] = ways to reach (r, c): a wall has 0 ways, otherwise it is the sum of the ways to reach the cell
    /// above and the cell to the left. A single rolling row suffices since each row depends only on the previous
    /// one. The start and end are guaranteed open by the prompt, but a wall on the start is handled anyway (0
    /// paths). Only the value 1 is a wall (as in the Python); the grid is not modified. Counts use a checked
    /// addition, so a result beyond the long range throws OverflowException (an ArithmeticException).
    ///
    /// Time Complexity: O(rows * cols)
    /// Space Complexity: O(cols)
    /// </summary>
    public static long CountPaths(int[][] grid)
    {
        if (grid.Length == 0 || grid[0].Length == 0)
        {
            return 0;
        }

        int cols = grid[0].Length;
        long[] ways = new long[cols];
        ways[0] = grid[0][0] == 0 ? 1 : 0;

        foreach (int[] row in grid)
        {
            for (int c = 0; c < cols; c++)
            {
                if (row[c] == 1)
                {
                    ways[c] = 0;
                }
                else if (c > 0)
                {
                    ways[c] = checked(ways[c] + ways[c - 1]);
                }
            }
        }
        return ways[cols - 1];
    }

    /// <summary>Independent oracle (not in the Python): the full 2-D table instead of one rolling row.</summary>
    public static long CountPathsTable(int[][] grid)
    {
        if (grid.Length == 0 || grid[0].Length == 0)
        {
            return 0;
        }
        int rows = grid.Length;
        int cols = grid[0].Length;
        long[][] ways = new long[rows][];
        for (int r = 0; r < rows; r++)
        {
            ways[r] = new long[cols];
        }
        for (int r = 0; r < rows; r++)
        {
            for (int c = 0; c < cols; c++)
            {
                if (grid[r][c] == 1)
                {
                    continue;
                }
                if (r == 0 && c == 0)
                {
                    ways[r][c] = 1;
                }
                else
                {
                    ways[r][c] = (r > 0 ? ways[r - 1][c] : 0) + (c > 0 ? ways[r][c - 1] : 0);
                }
            }
        }
        return ways[rows - 1][cols - 1];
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

    private static string DeepToString(int[][] grid)
    {
        return "[" + string.Join(", ", grid.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][][] grids = new int[][][]
        {
            new int[][] { new[] { 0, 0, 1 }, new[] { 0, 0, 1 }, new[] { 1, 0, 0 } },
            new int[][] { new[] { 0 } },
            new int[][] { new[] { 0, 0 }, new[] { 0, 0 } },
            new int[][] { new[] { 0, 1 }, new[] { 1, 0 } },                                   // walled off
            new int[][] { new[] { 0, 0, 0 }, new[] { 0, 1, 0 }, new[] { 0, 0, 0 } },          // wall in the middle
            new int[][] { new[] { 0, 0, 0, 0 } },                                             // single row
            new int[][] { new[] { 0 }, new[] { 0 }, new[] { 0 } },                            // single column
            new int[][] { new[] { 0, 0, 0 }, new[] { 0, 0, 0 }, new[] { 0, 0, 0 } },          // no walls: C(4, 2)
            // Hand count: (1,1) is reachable 1 way, (1,2) 1 way, (2,1) 1 way,
            // so (2,2) = (2,1) + (1,2) = 2.
            new int[][] { new[] { 0, 1, 0 }, new[] { 0, 0, 0 }, new[] { 1, 0, 0 } },
            new int[0][],
        };
        long[] expecteds = { 2, 1, 2, 0, 2, 1, 1, 6, 2, 0 };
        int number = 0;
        for (int i = 0; i < grids.Length; i++)
        {
            number++;
            int[][] snapshot = new int[grids[i].Length][];
            for (int r = 0; r < snapshot.Length; r++)
            {
                snapshot[r] = (int[])grids[i][r].Clone();
            }
            long result = UniquePathsWithObstacles.CountPaths(grids[i]);
            bool ok = result == expecteds[i] && DeepEquals(grids[i], snapshot);
            Check(number, ok, $"grid={DeepToString(grids[i])} | Expected: {expecteds[i]}, Got: {result}");
        }

        // Extra: random grids against the full-table oracle.
        number++;
        JavaRandom rng = new JavaRandom(808);
        List<string> bad = new List<string>();
        int reachable = 0;
        for (int round = 0; round < 1000; round++)
        {
            int gridRows = 1 + rng.NextInt(7);
            int gridCols = 1 + rng.NextInt(7);
            int[][] grid = new int[gridRows][];
            for (int r = 0; r < gridRows; r++)
            {
                grid[r] = new int[gridCols];
            }
            foreach (int[] row in grid)
            {
                for (int c = 0; c < row.Length; c++)
                {
                    row[c] = rng.NextInt(5) == 0 ? 1 : 0;
                }
            }
            grid[0][0] = 0;
            grid[grid.Length - 1][grid[0].Length - 1] = 0;
            long result = UniquePathsWithObstacles.CountPaths(grid);
            if (result > 0)
            {
                reachable++;
            }
            if (result != UniquePathsWithObstacles.CountPathsTable(grid))
            {
                bad.Add(DeepToString(grid));
            }
        }
        string badText = "[" + string.Join(", ", bad.GetRange(0, Math.Min(1, bad.Count))) + "]";
        Check(number, bad.Count == 0 && reachable > 300,
            $"1000 seeded random grids match the full-table oracle ({reachable} reachable) | Bad: {badText}");

        return failures > 0 ? 1 : 0;
    }
}
