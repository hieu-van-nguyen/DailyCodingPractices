/*
 * This problem was asked by Google.
 *
 * You are given a 2D matrix of 1s and 0s where 1 represents land and 0 represents water.
 *
 * Grid cells are connected horizontally orvertically (not diagonally). The grid is completely surrounded by water, and there is exactly one island (i.e., one or more connected land cells).
 *
 * An island is a group is cells connected horizontally or vertically, but not diagonally. There is guaranteed to be exactly one island in this grid, and the island doesn't have water inside that isn't connected to the water around the island. Each cell has a side length of 1.
 *
 * Determine the perimeter of this island.
 *
 * For example, given the following matrix:
 *
 * {{0, 1, 1, 0},
 *  {1, 1, 1, 0},
 *  {0, 1, 1, 0},
 *  {0, 0, 1, 0}}
 *
 * Return 14
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_IslandPerimeter;

public static class IslandPerimeter
{
    /// <summary>
    /// Every land cell contributes 4 sides, and every pair of land cells that share a side hides 2 of them (one from
    /// each cell). So perimeter = 4 * landCells - 2 * adjacentLandPairs. Only the right and the lower
    /// neighbour of each cell are checked, so each pair is counted once. No search is needed because the prompt
    /// promises a single island with no enclosed lakes (water inside an island would be counted as perimeter too,
    /// since it also borders land).
    ///
    /// The grid must be a rectangle of 0s and 1s, otherwise ArgumentException.
    /// (Java's islandPerimeter is named Compute here: a member may not share its enclosing type's name.)
    ///
    /// Time Complexity: O(rows * cols)
    /// Space Complexity: O(1)
    /// </summary>
    public static long Compute(int[]?[]? grid)
    {
        Validate(grid);
        int[]?[] cells = grid!;
        long land = 0;
        long pairs = 0;
        for (int r = 0; r < cells.Length; r++)
        {
            int[] row = cells[r]!;
            for (int c = 0; c < row.Length; c++)
            {
                if (row[c] != 0)
                {
                    land++;
                    if (c + 1 < row.Length && row[c + 1] != 0)
                    {
                        pairs++;
                    }
                    if (r + 1 < cells.Length && cells[r + 1]![c] != 0)
                    {
                        pairs++;
                    }
                }
            }
        }
        return 4 * land - 2 * pairs;
    }

    private static void Validate(int[]?[]? grid)
    {
        if (grid == null)
        {
            throw new ArgumentException("grid must be a rectangular array of rows");
        }
        foreach (int[]? row in grid)
        {
            if (row == null || row.Length != grid[0]!.Length)
            {
                throw new ArgumentException("grid must be a rectangular array of rows");
            }
        }
        foreach (int[]? row in grid)
        {
            foreach (int cell in row!)
            {
                if (cell != 0 && cell != 1)
                {
                    throw new ArgumentException("grid cells must be 0 or 1");
                }
            }
        }
    }

    /// <summary>
    /// Independent oracle: draw every land cell's four unit edges and cancel the ones drawn twice (shared by two
    /// cells); what remains is the boundary.
    /// </summary>
    public static long IslandPerimeterByEdges(int[][] grid)
    {
        HashSet<long> edges = new HashSet<long>();
        for (int r = 0; r < grid.Length; r++)
        {
            for (int c = 0; c < grid[r].Length; c++)
            {
                if (grid[r][c] != 0)
                {
                    long[] drawn = new long[] { Edge(0, r, c), Edge(0, r + 1, c), Edge(1, r, c), Edge(1, r, c + 1) };
                    foreach (long e in drawn)
                    {
                        if (!edges.Add(e))
                        {
                            edges.Remove(e);          // symmetric difference: drawn twice cancels out
                        }
                    }
                }
            }
        }
        return edges.Count;
    }

    private static long Edge(int kind, int r, int c)
    {
        return ((kind * 1_000_003L + r) * 1_000_003L) + c;
    }
}

// --- Test Suite ---

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        unchecked
        {
            seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
            return (int)(seed >>> (48 - bits));
        }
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

    /// <summary>Java Arrays.deepToString for a 2D int array.</summary>
    private static string DeepToString(int[][] grid)
    {
        return "[" + string.Join(", ", grid.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    private static int[][] G(params int[][] rows)
    {
        return rows;
    }

    private static int[]?[] GNullable(params int[]?[] rows)
    {
        return rows;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] grid = G(new[] { 0, 1, 1, 0 }, new[] { 1, 1, 1, 0 }, new[] { 0, 1, 1, 0 }, new[] { 0, 0, 1, 0 });
        long result = IslandPerimeter.Compute(grid);
        Check(1, result == 14, $"prompt example | Expected: 14, Got: {result}");

        int[][][] grids = new int[][][]
        {
            G(new[] { 1 }),
            G(new[] { 1, 1 }),
            G(new[] { 1 }, new[] { 1 }),
            G(new[] { 1, 1 }, new[] { 1, 1 }),
            G(new[] { 0, 1, 0 }, new[] { 1, 1, 1 }, new[] { 0, 1, 0 }),
            G(new[] { 1, 1, 1 }),
            G(new[] { 1, 0, 1 }),
            G(new[] { 0 }),
            G(),
            G(new[] { 1, 1, 1 }, new[] { 1, 0, 1 }, new[] { 1, 1, 1 })
        };
        long[] expecteds = { 4, 6, 6, 8, 12, 8, 8, 0, 0, 16 };
        int testNumber = 1;
        for (int i = 0; i < grids.Length; i++)
        {
            testNumber++;
            result = IslandPerimeter.Compute(grids[i]);
            Check(testNumber, result == expecteds[i] && expecteds[i] == IslandPerimeter.IslandPerimeterByEdges(grids[i]),
                    $"{DeepToString(grids[i])} | Expected: {expecteds[i]}, Got: {result}");
        }

        testNumber++;
        // Python also feeds booleans, strings and non-lists; in C# the nearest bad inputs are ragged rows,
        // out-of-range cell values, null rows and a null grid.
        List<string> accepted = new List<string>();
        int[]?[]?[] badGrids =
        {
            GNullable(new[] { 1, 0 }, new[] { 1 }),
            GNullable(new[] { 2 }),
            GNullable(new[] { -1 }),
            GNullable(new[] { 1, 0 }, null),
            null,
            GNullable(new[] { 0, 1 }, new[] { 1, 0, 1 })
        };
        string[] badNames = { "ragged", "cell 2", "cell -1", "null row", "null grid", "ragged wider row" };
        for (int i = 0; i < badGrids.Length; i++)
        {
            try
            {
                IslandPerimeter.Compute(badGrids[i]);
                accepted.Add(badNames[i]);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(testNumber, accepted.Count == 0,
                "ragged grids, other cell values and null grids/rows raise IllegalArgumentException | Accepted: [" + string.Join(", ", accepted) + "]");

        testNumber++;
        JavaRandom rng = new JavaRandom(192);
        int bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            int rows = 1 + rng.NextInt(8);
            int cols = 1 + rng.NextInt(8);
            int[][] g = new int[rows][];
            for (int k = 0; k < rows; k++)
            {
                g[k] = new int[cols];
            }
            foreach (int[] row in g)
            {
                for (int c = 0; c < cols; c++)
                {
                    row[c] = rng.NextInt(2);
                }
            }
            if (IslandPerimeter.Compute(g) != IslandPerimeter.IslandPerimeterByEdges(g))
            {
                bad++;
            }
        }
        Check(testNumber, bad == 0, "1000 seeded random grids equal the edge-cancelling method (also for several "
                + "islands, where it is the total boundary) | Bad: " + bad);

        testNumber++;
        int n = 1000;
        int[][] block = new int[n][];
        for (int k = 0; k < n; k++)
        {
            block[k] = new int[n];
        }
        foreach (int[] blockRow in block)
        {
            Array.Fill(blockRow, 1);
        }
        Check(testNumber, IslandPerimeter.Compute(block) == 4L * n,
                "a " + n + " x " + n + " block of land in a single pass: perimeter " + 4 * n);

        return failures > 0 ? 1 : 0;
    }
}
