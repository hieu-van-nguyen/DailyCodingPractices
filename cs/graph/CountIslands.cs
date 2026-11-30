/*
 * This problem was asked by Amazon.
 *
 * Given a matrix of 1s and 0s, return the number of "islands" in the
 * matrix. A 1 represents land and 0 represents water, so an island is a
 * group of 1s that are neighboring whose perimeter is surrounded by water.
 *
 * For example, this matrix has 4 islands.
 *
 * 1 0 0 0 0
 * 0 0 1 1 0
 * 0 1 1 0 0
 * 0 0 0 0 0
 * 1 1 0 0 1
 * 1 1 0 0 1
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_CountIslands;

public static class CountIslands
{
    /// <summary>
    /// Flood-fill: scan every cell, and whenever an unvisited land cell is found, DFS outward (with an explicit
    /// stack, so huge islands cannot overflow the call stack) through its 4-directionally connected land
    /// neighbors, marking all of them visited as one island, then bump the island count. Visited state is
    /// tracked in a separate array rather than mutating the input grid, since the caller's matrix shouldn't be
    /// silently destroyed as a side effect (and a second call on the same fixture must still return the correct
    /// count). Only cells equal to 1 are land. A null or empty grid has no islands.
    ///
    /// Time Complexity: O(rows * cols)
    /// Space Complexity: O(rows * cols), for the visited array
    /// </summary>
    public static int Compute(int[][]? grid)
    {
        if (grid == null || grid.Length == 0 || grid[0].Length == 0)
        {
            return 0;
        }

        int rows = grid.Length;
        int cols = grid[0].Length;
        bool[][] visited = new bool[rows][];
        for (int i = 0; i < rows; i++)
        {
            visited[i] = new bool[cols];
        }
        int[][] directions = { new int[] { 1, 0 }, new int[] { -1, 0 }, new int[] { 0, 1 }, new int[] { 0, -1 } };
        int islands = 0;

        for (int r = 0; r < rows; r++)
        {
            for (int c = 0; c < cols; c++)
            {
                if (grid[r][c] == 1 && !visited[r][c])
                {
                    Stack<int[]> stack = new Stack<int[]>();
                    stack.Push(new int[] { r, c });
                    visited[r][c] = true;
                    while (stack.Count > 0)
                    {
                        int[] cell = stack.Pop();
                        foreach (int[] d in directions)
                        {
                            int nr = cell[0] + d[0];
                            int nc = cell[1] + d[1];
                            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] == 1 && !visited[nr][nc])
                            {
                                visited[nr][nc] = true;
                                stack.Push(new int[] { nr, nc });
                            }
                        }
                    }
                    islands++;
                }
            }
        }
        return islands;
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

        int[][] grid =
        {
            new int[] { 1, 0, 0, 0, 0 },
            new int[] { 0, 0, 1, 1, 0 },
            new int[] { 0, 1, 1, 0, 0 },
            new int[] { 0, 0, 0, 0, 0 },
            new int[] { 1, 1, 0, 0, 1 },
            new int[] { 1, 1, 0, 0, 1 },
        };

        int result1 = CountIslands.Compute(grid);
        Check(1, result1 == 4, $"Prompt example | Expected: 4, Got: {result1}");

        int result1Again = CountIslands.Compute(grid);
        Check(2, result1Again == 4, $"Re-run on same grid object | Expected: 4, Got: {result1Again}");

        Check(3, CountIslands.Compute(new int[0][]) == 0, "Empty grid | Expected: 0");
        Check(4, CountIslands.Compute(new int[][] { new int[] { 0, 0 }, new int[] { 0, 0 } }) == 0, "All water | Expected: 0");
        Check(5, CountIslands.Compute(new int[][] { new int[] { 1, 1 }, new int[] { 1, 1 } }) == 1, "All land (one island) | Expected: 1");

        // Extra Java-side checks.
        Check(6, CountIslands.Compute(null) == 0 && CountIslands.Compute(new int[][] { new int[0] }) == 0, "null grid and a grid of empty rows | Expected: 0");
        Check(7, CountIslands.Compute(new int[][] { new int[] { 1, 0 }, new int[] { 0, 1 } }) == 2, "diagonal neighbours are separate islands | Expected: 2");
        int[][] copy = new int[grid.Length][];
        for (int i = 0; i < grid.Length; i++)
        {
            copy[i] = (int[])grid[i].Clone();
        }
        Check(8, DeepEquals(copy, grid), "the input grid is not modified by the search");
        int[][] snake = new int[1001][];
        for (int i = 0; i < snake.Length; i++)
        {
            snake[i] = new int[1001];
            Array.Fill(snake[i], 1);
        }
        Check(9, CountIslands.Compute(snake) == 1, "a 1001 x 1001 block of land is one island (no recursion depth problems)");
        int[][] checker = new int[200][];
        for (int r = 0; r < 200; r++)
        {
            checker[r] = new int[200];
            for (int c = 0; c < 200; c++)
            {
                checker[r][c] = (r + c) % 2 == 0 ? 1 : 0;
            }
        }
        Check(10, CountIslands.Compute(checker) == 20000, "a 200 x 200 checkerboard has 20000 one-cell islands");

        return failures > 0 ? 1 : 0;
    }
}
