/*
 * This problem was asked by Uber.
 *
 * You are given a 2-d matrix where each cell consists of either /, \, or an
 * empty space. Write an algorithm that determines into how many regions the
 * slashes divide the space.
 *
 * For example, suppose the input for a three-by-six grid is the following:
 *
 * \    /
 *  \  /
 *   \/
 *
 * Considering the edges of the matrix as boundaries, this divides the grid
 * into three triangles, so you should return 3
 *
 * (C#: the grid is a string[], one string per row.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Dcp_graph_RegionsBySlashes;

/// <summary>Exact port of java.util.Random's 48-bit LCG (only what the tests need).</summary>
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

public static class RegionsBySlashes
{
    private const int Top = 0;
    private const int Right = 1;
    private const int Bottom = 2;
    private const int Left = 3;

    private static int MaxWidth(string[] grid)
    {
        int cols = 0;
        foreach (string row in grid)
        {
            cols = Math.Max(cols, row.Length);
        }
        return cols;
    }

    private static char CharAt(string row, int c)
    {
        return c < row.Length ? row[c] : ' ';
    }

    private static int Find(int[] parent, int x)
    {
        int node = x;
        while (parent[node] != node)
        {
            parent[node] = parent[parent[node]];
            node = parent[node];
        }
        return node;
    }

    private static void Union(int[] parent, int a, int b)
    {
        parent[Find(parent, a)] = Find(parent, b);
    }

    /// <summary>
    /// Cut every cell into four triangles by its two diagonals: top (0), right (1), bottom (2) and left (3).
    /// Inside a cell the characters decide which triangles are connected:
    /// ' ' : no wall, all four are one piece;
    /// '/' : the wall runs from bottom-left to top-right, so top joins left and bottom joins right;
    /// '\' : the wall runs from top-left to bottom-right, so top joins right and bottom joins left.
    /// Between cells there is never a wall: a cell's bottom triangle joins the top triangle of the cell below,
    /// and its right triangle joins the left triangle of the cell to the right. The edges of the grid are the
    /// outer boundary, so nothing outside is counted. The regions are then the connected components of the
    /// triangles, counted with union-find.
    ///
    /// Rows shorter than the longest are padded on the right with spaces (editors strip trailing blanks, as in
    /// the prompt's picture). Any character other than '/', '\' and ' ' throws ArgumentException.
    /// An empty grid has 0 regions.
    ///
    /// Time Complexity: O(R * C * alpha(R * C))
    /// Space Complexity: O(R * C)
    /// </summary>
    public static int CountRegions(string[] grid)
    {
        int rows = grid.Length;
        int cols = MaxWidth(grid);
        foreach (string row in grid)
        {
            for (int i = 0; i < row.Length; i++)
            {
                char ch = row[i];
                if (ch != ' ' && ch != '/' && ch != '\\')
                {
                    throw new ArgumentException("cells must be '/', '\\' or ' '");
                }
            }
        }
        if (rows == 0 || cols == 0)
        {
            return 0;
        }

        int[] parent = new int[4 * rows * cols];
        for (int i = 0; i < parent.Length; i++)
        {
            parent[i] = i;
        }

        for (int r = 0; r < rows; r++)
        {
            for (int c = 0; c < cols; c++)
            {
                int baseIndex = 4 * (r * cols + c);
                char ch = CharAt(grid[r], c);
                if (ch == ' ')
                {
                    Union(parent, baseIndex + Top, baseIndex + Right);
                    Union(parent, baseIndex + Top, baseIndex + Bottom);
                    Union(parent, baseIndex + Top, baseIndex + Left);
                }
                else if (ch == '/')
                {
                    Union(parent, baseIndex + Top, baseIndex + Left);
                    Union(parent, baseIndex + Bottom, baseIndex + Right);
                }
                else
                {
                    Union(parent, baseIndex + Top, baseIndex + Right);
                    Union(parent, baseIndex + Bottom, baseIndex + Left);
                }
                if (r + 1 < rows)
                {
                    Union(parent, baseIndex + Bottom, 4 * ((r + 1) * cols + c) + Top);
                }
                if (c + 1 < cols)
                {
                    Union(parent, baseIndex + Right, 4 * (r * cols + c + 1) + Left);
                }
            }
        }
        int regions = 0;
        for (int x = 0; x < parent.Length; x++)
        {
            if (Find(parent, x) == x)
            {
                regions++;
            }
        }
        return regions;
    }

    /// <summary>
    /// Independent oracle: draw each cell as a 3 x 3 block of pixels with the slash drawn as three blocked
    /// pixels along a diagonal, then count the 4-connected groups of open pixels with an ordinary flood fill.
    /// </summary>
    public static int CountRegionsByFloodFill(string[] grid)
    {
        int rows = grid.Length;
        int cols = MaxWidth(grid);
        if (rows == 0 || cols == 0)
        {
            return 0;
        }
        int height = 3 * rows;
        int width = 3 * cols;
        bool[,] blocked = new bool[height, width];
        for (int r = 0; r < rows; r++)
        {
            for (int c = 0; c < cols; c++)
            {
                char ch = CharAt(grid[r], c);
                for (int i = 0; i < 3; i++)
                {
                    if (ch == '/')
                    {
                        blocked[3 * r + i, 3 * c + 2 - i] = true;
                    }
                    else if (ch == '\\')
                    {
                        blocked[3 * r + i, 3 * c + i] = true;
                    }
                }
            }
        }
        bool[,] seen = new bool[height, width];
        int regions = 0;
        int[][] steps = new int[][] { new int[] { 1, 0 }, new int[] { -1, 0 }, new int[] { 0, 1 }, new int[] { 0, -1 } };
        for (int r = 0; r < height; r++)
        {
            for (int c = 0; c < width; c++)
            {
                if (blocked[r, c] || seen[r, c])
                {
                    continue;
                }
                regions++;
                seen[r, c] = true;
                Stack<int[]> stack = new Stack<int[]>();
                stack.Push(new int[] { r, c });
                while (stack.Count > 0)
                {
                    int[] cell = stack.Pop();
                    foreach (int[] step in steps)
                    {
                        int ny = cell[0] + step[0];
                        int nx = cell[1] + step[1];
                        if (0 <= ny && ny < height && 0 <= nx && nx < width && !blocked[ny, nx] && !seen[ny, nx])
                        {
                            seen[ny, nx] = true;
                            stack.Push(new int[] { ny, nx });
                        }
                    }
                }
            }
        }
        return regions;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] promptGrid = { "\\    /", " \\  / ", "  \\/  " };
        int result = RegionsBySlashes.CountRegions(promptGrid);
        Check(1, result == 3, "prompt example (a V of slashes) | Expected: 3, Got: " + result);

        string[] trimmed = { "\\    /", " \\  /", "  \\/" };
        Check(2, RegionsBySlashes.CountRegions(trimmed) == 3, "the same picture with trailing blanks stripped is padded back to width 6");

        string[] names =
        {
            "empty grid", "one blank cell", "one slash splits its cell", "one backslash splits its cell",
            "all blank 3 x 3", "a diamond of four slashes", "four parallel slashes",
            "an X: four triangles meeting in the middle", "a lone row of slashes",
        };
        string[][] grids = new string[][]
        {
            new string[0], new string[] { " " }, new string[] { "/" }, new string[] { "\\" },
            new string[] { "   ", "   ", "   " }, new string[] { "/\\", "\\/" }, new string[] { "//", "//" },
            new string[] { "\\/", "/\\" }, new string[] { "/ /" },
        };
        int[] expecteds = { 0, 1, 2, 2, 1, 5, 4, 4, 3 };
        int number = 2;
        for (int i = 0; i < names.Length; i++)
        {
            number++;
            result = RegionsBySlashes.CountRegions(grids[i]);
            int oracle = RegionsBySlashes.CountRegionsByFloodFill(grids[i]);
            Check(number, result == expecteds[i] && expecteds[i] == oracle, names[i] + " | Expected: " + expecteds[i]
                + ", Got: " + result + ", flood fill: " + oracle);
        }

        number++;
        int accepted = 0;
        foreach (string[] badGrid in new string[][] { new string[] { "a" }, new string[] { "/ x" } })
        {
            try
            {
                RegionsBySlashes.CountRegions(badGrid);
                accepted++;
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, accepted == 0, "other characters raise ArgumentException | Accepted: " + accepted);

        number++;
        JavaRandom rng = new JavaRandom(119);
        string alphabet = " /\\";
        int badRounds = 0;
        SortedSet<int> seen = new SortedSet<int>();
        for (int round = 0; round < 1500; round++)
        {
            int rows = 1 + rng.NextInt(5);
            int cols = 1 + rng.NextInt(6);
            string[] grid = new string[rows];
            for (int r = 0; r < rows; r++)
            {
                StringBuilder row = new StringBuilder();
                for (int c = 0; c < cols; c++)
                {
                    row.Append(alphabet[rng.NextInt(3)]);
                }
                grid[r] = row.ToString();
            }
            int regions = RegionsBySlashes.CountRegions(grid);
            seen.Add(regions);
            if (regions != RegionsBySlashes.CountRegionsByFloodFill(grid))
            {
                badRounds++;
            }
        }
        Check(number, badRounds == 0 && seen.Count >= 6,
            "1500 seeded random grids match the 3x-upscaled flood fill (region counts seen: [" + string.Join(", ", seen)
                + "]) | Bad: " + badRounds);

        return failures > 0 ? 1 : 0;
    }
}
