/*
 * This problem was asked by Palantir.
 *
 * A typical American-style crossword puzzle grid is an N x N matrix with
 * black and white squares, which obeys the following rules:
 *
 * Every white square must be part of an "across" word and a "down" word.
 * No word can be fewer than three letters long.
 * Every white square must be reachable from every other white square.
 * The grid is rotationally symmetric (for example, the colors of the top left
 * and bottom right squares must match).
 * Write a program to determine whether a given matrix qualifies as a
 * crossword grid.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_simulation_CrosswordGridValidator;

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
internal sealed class JavaRandom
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
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            int u = r;
            while (true)
            {
                r = u % bound;
                if (unchecked(u - r + m) >= 0)
                {
                    break;
                }
                u = Next(31);
            }
        }
        return r;
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }
}

public static class CrosswordGridValidator
{
    public const char Black = '#';

    /// <summary>Java's new T[rows][cols]: a jagged array with every row allocated.</summary>
    private static T[][] Matrix<T>(int rows, int cols)
    {
        T[][] matrix = new T[rows][];
        for (int i = 0; i < rows; i++)
        {
            matrix[i] = new T[cols];
        }
        return matrix;
    }

    // --- adapters: Black ('#') is a black square and anything else is a white one ---

    private static bool[][] WhiteFrom(int n, int[] rowLengths, Func<int, int, bool> isBlack)
    {
        foreach (int length in rowLengths)
        {
            if (length != n)
            {
                throw new ArgumentException("the grid must be square");
            }
        }
        bool[][] white = Matrix<bool>(n, n);
        for (int r = 0; r < n; r++)
        {
            for (int c = 0; c < n; c++)
            {
                white[r][c] = !isBlack(r, c);
            }
        }
        return white;
    }

    private static bool[][] ToWhite(string[] grid)
    {
        int[] lengths = new int[grid.Length];
        for (int i = 0; i < grid.Length; i++)
        {
            lengths[i] = grid[i].Length;
        }
        return WhiteFrom(grid.Length, lengths, (r, c) => grid[r][c] == Black);
    }

    private static bool[][] ToWhite(char[][] grid)
    {
        int[] lengths = new int[grid.Length];
        for (int i = 0; i < grid.Length; i++)
        {
            lengths[i] = grid[i].Length;
        }
        return WhiteFrom(grid.Length, lengths, (r, c) => grid[r][c] == Black);
    }

    private static bool[][] ToWhite(object[][] grid)
    {
        int[] lengths = new int[grid.Length];
        for (int i = 0; i < grid.Length; i++)
        {
            lengths[i] = grid[i].Length;
        }
        return WhiteFrom(grid.Length, lengths, (r, c) =>
        {
            object cell = grid[r][c];
            return (cell is string text && text == "#") || (cell is char ch && ch == Black);
        });
    }

    public static bool IsValidCrossword(string[] grid)
    {
        return IsValidCrossword(ToWhite(grid));
    }

    public static bool IsValidCrossword(char[][] grid)
    {
        return IsValidCrossword(ToWhite(grid));
    }

    /// <summary>Cells of any type: only the string "#" or the character '#' is black, so letters or numbers are white.</summary>
    public static bool IsValidCrossword(object[][] grid)
    {
        return IsValidCrossword(ToWhite(grid));
    }

    /// <summary>
    /// The grid is N strings of N cells; Black ('#') is a black square and anything else is a white one. The four
    /// rules become:
    /// 1. Across and down words: a white square's across word is the run of white squares around it in its row, its
    /// down word the run in its column, and each must be 3 or more squares long. A run of 1 is not a word (the
    /// square would lack an across or a down word entirely) and a run of 2 is a word that is too short. So every
    /// white square must sit in a horizontal run AND a vertical run of length at least 3, which covers the first two
    /// rules together.
    /// 2. Connectivity: a flood fill from any white square must reach all the white squares (moving up, down,
    /// left, right).
    /// 3. Rotational symmetry: cell (r, c) and cell (N-1-r, N-1-c) have the same colour, a 180 degree turn.
    /// A grid that is not square throws <see cref="ArgumentException"/>. An empty grid has no squares to violate
    /// any rule and is valid; an all-black grid has no white squares and is valid too (there is nothing to connect
    /// or fill).
    ///
    /// Time Complexity: O(N^2)
    /// Space Complexity: O(N^2)
    /// </summary>
    private static bool IsValidCrossword(bool[][] white)
    {
        int n = white.Length;

        for (int r = 0; r < n; r++)                                         // rule 4: 180 degree symmetry
        {
            for (int c = 0; c < n; c++)
            {
                if (white[r][c] != white[n - 1 - r][n - 1 - c])
                {
                    return false;
                }
            }
        }

        int[][] across = Matrix<int>(n, n);                                 // length of the run each cell belongs to
        int[][] down = Matrix<int>(n, n);
        for (int r = 0; r < n; r++)
        {
            int c = 0;
            while (c < n)
            {
                if (!white[r][c])
                {
                    c++;
                    continue;
                }
                int end = c;
                while (end < n && white[r][end])
                {
                    end++;
                }
                for (int k = c; k < end; k++)
                {
                    across[r][k] = end - c;
                }
                c = end;
            }
        }
        for (int c = 0; c < n; c++)
        {
            int r = 0;
            while (r < n)
            {
                if (!white[r][c])
                {
                    r++;
                    continue;
                }
                int end = r;
                while (end < n && white[end][c])
                {
                    end++;
                }
                for (int k = r; k < end; k++)
                {
                    down[k][c] = end - r;
                }
                r = end;
            }
        }
        int whiteCount = 0;
        int first = -1;
        for (int r = 0; r < n; r++)
        {
            for (int c = 0; c < n; c++)
            {
                if (white[r][c])
                {
                    if (across[r][c] < 3 || down[r][c] < 3)                 // rules 1 and 2
                    {
                        return false;
                    }
                    if (first < 0)
                    {
                        first = r * n + c;
                    }
                    whiteCount++;
                }
            }
        }

        if (whiteCount > 0)                                                 // rule 3: connected
        {
            bool[][] seen = Matrix<bool>(n, n);
            Queue<int[]> queue = new Queue<int[]>();
            seen[first / n][first % n] = true;
            queue.Enqueue(new int[] { first / n, first % n });
            int reached = 1;
            int[][] steps = new int[][] { new int[] { 1, 0 }, new int[] { -1, 0 }, new int[] { 0, 1 }, new int[] { 0, -1 } };
            while (queue.Count > 0)
            {
                int[] cell = queue.Dequeue();
                foreach (int[] step in steps)
                {
                    int nr = cell[0] + step[0];
                    int nc = cell[1] + step[1];
                    if (nr >= 0 && nr < n && nc >= 0 && nc < n && white[nr][nc] && !seen[nr][nc])
                    {
                        seen[nr][nc] = true;
                        reached++;
                        queue.Enqueue(new int[] { nr, nc });
                    }
                }
            }
            if (reached != whiteCount)
            {
                return false;
            }
        }
        return true;
    }

    public static bool IsValidCrosswordByWords(string[] grid)
    {
        return IsValidCrosswordByWords(ToWhite(grid));
    }

    public static bool IsValidCrosswordByWords(char[][] grid)
    {
        return IsValidCrosswordByWords(ToWhite(grid));
    }

    /// <summary>
    /// Independent oracle: extract the actual words (maximal runs of white squares, found by splitting each row and
    /// column string on black squares), and check the rules on those words and on the cells.
    /// </summary>
    private static bool IsValidCrosswordByWords(bool[][] whiteCells)
    {
        int n = whiteCells.Length;
        string[] rows = new string[n];
        string[] cols = new string[n];
        for (int r = 0; r < n; r++)
        {
            StringBuilder sb = new StringBuilder();
            for (int c = 0; c < n; c++)
            {
                sb.Append(whiteCells[r][c] ? '.' : Black);
            }
            rows[r] = sb.ToString();
        }
        for (int c = 0; c < n; c++)
        {
            StringBuilder sb = new StringBuilder();
            for (int r = 0; r < n; r++)
            {
                sb.Append(rows[r][c]);
            }
            cols[c] = sb.ToString();
        }

        List<int[]> across = Slots(rows);
        List<int[]> down = Slots(cols);
        foreach (List<int[]> list in new List<int[]>[] { across, down })
        {
            foreach (int[] slot in list)
            {
                if (slot[2] < 3)
                {
                    return false;
                }
            }
        }
        HashSet<int> coveredAcross = new HashSet<int>();
        foreach (int[] slot in across)
        {
            for (int c = slot[1]; c < slot[1] + slot[2]; c++)
            {
                coveredAcross.Add(slot[0] * n + c);
            }
        }
        HashSet<int> coveredDown = new HashSet<int>();
        foreach (int[] slot in down)
        {
            for (int r = slot[1]; r < slot[1] + slot[2]; r++)
            {
                coveredDown.Add(r * n + slot[0]);
            }
        }
        HashSet<int> white = new HashSet<int>();
        for (int r = 0; r < n; r++)
        {
            for (int c = 0; c < n; c++)
            {
                if (rows[r][c] == '.')
                {
                    white.Add(r * n + c);
                }
            }
        }
        if (!white.SetEquals(coveredAcross) || !white.SetEquals(coveredDown))
        {
            return false;
        }
        for (int r = 0; r < n; r++)
        {
            for (int c = 0; c < n; c++)
            {
                if ((rows[r][c] == '.') != (rows[n - 1 - r][n - 1 - c] == '.'))
                {
                    return false;
                }
            }
        }
        if (white.Count > 0)                                                // connectivity by repeatedly growing a region
        {
            HashSet<int> region = new HashSet<int>();
            region.Add(white.First());
            bool grew = true;
            while (grew)
            {
                grew = false;
                foreach (int cell in region.ToList())
                {
                    int r = cell / n;
                    int c = cell % n;
                    int[][] neighbours = new int[][]
                    {
                        new int[] { r + 1, c }, new int[] { r - 1, c }, new int[] { r, c + 1 }, new int[] { r, c - 1 },
                    };
                    foreach (int[] nb in neighbours)
                    {
                        if (nb[0] < 0 || nb[0] >= n || nb[1] < 0 || nb[1] >= n)
                        {
                            continue;
                        }
                        int code = nb[0] * n + nb[1];
                        if (white.Contains(code) && !region.Contains(code))
                        {
                            region.Add(code);
                            grew = true;
                        }
                    }
                }
            }
            if (!region.SetEquals(white))
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>Each slot is {lineIndex, startPosition, length}: a maximal run of non-black characters in a line.</summary>
    private static List<int[]> Slots(string[] lines)
    {
        List<int[]> found = new List<int[]>();
        for (int index = 0; index < lines.Length; index++)
        {
            int position = 0;
            foreach (string piece in lines[index].Split(Black))
            {
                if (piece.Length != 0)
                {
                    found.Add(new int[] { index, position, piece.Length });
                }
                position += piece.Length + 1;
            }
        }
        return found;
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

    private static string Lower(bool value)
    {
        return value ? "true" : "false";
    }

    private static string[] Repeat(string row, int times)
    {
        string[] grid = new string[times];
        Array.Fill(grid, row);
        return grid;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        object[][] testCases =
        {
            new object[] { "empty grid", new string[0], true },
            new object[] { "a single black square", new string[] { "#" }, true },
            new object[] { "a single white square (a word of length 1)", new string[] { "." }, false },
            new object[] { "3 x 3 all white", new string[] { "...", "...", "..." }, true },
            new object[] { "5 x 5 all white", Repeat(".....", 5), true },
            new object[] { "2 x 2 all white (words of length 2)", new string[] { "..", ".." }, false },
            new object[] { "5 x 5 with a black centre: runs of length 2", new string[] { ".....", ".....", "..#..", ".....", "....." }, false },
            new object[] { "5 x 5 with all four corners black: symmetric, every run has 3 squares",
                new string[] { "#...#", ".....", ".....", ".....", "#...#" }, true },
            new object[] { "a symmetric 7 x 7 pattern with black squares",
                new string[] { "...#...", ".......", ".......", "##...##", ".......", ".......", "...#..." }, true },
            new object[] { "a white square isolated in a black wall has runs of length 1",
                new string[] { "...#...", "...#...", "...#...", "###.###", "...#...", "...#...", "...#..." }, false },
            new object[] { "not symmetric", new string[] { "#....", ".....", ".....", ".....", "....." }, false },
            new object[] { "four 3 x 3 blocks cut apart by a black cross: symmetric, all runs are 3 long, but not connected",
                new string[] { "...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..." }, false },
            new object[] { "all black 3 x 3", new string[] { "###", "###", "###" }, true },
            new object[] { "a column of black squares making two 3-wide blocks, 7 x 7 split", Repeat(".#.#.#.", 7), false },
        };
        int number = 0;
        foreach (object[] testCase in testCases)
        {
            number++;
            string[] caseGrid = (string[])testCase[1];
            bool caseExpected = (bool)testCase[2];
            bool caseResult = CrosswordGridValidator.IsValidCrossword(caseGrid);
            bool caseOracle = CrosswordGridValidator.IsValidCrosswordByWords(caseGrid);
            Check(number, caseResult == caseExpected && caseOracle == caseExpected,
                $"{testCase[0]} | Expected: {Lower(caseExpected)}, Got: {Lower(caseResult)}, word-extraction oracle: {Lower(caseOracle)}");
        }

        number++;
        List<string> errors = new List<string>();
        foreach (string[] badShape in new string[][] { new string[] { "...", ".." }, new string[] { "....", "....", "...." } })
        {
            try
            {
                CrosswordGridValidator.IsValidCrossword(badShape);
                errors.Add("[" + string.Join(", ", badShape) + "]");
            }
            catch (ArgumentException)
            {
                // rejected as required
            }
        }
        Check(number, errors.Count == 0, "non-square grids raise IllegalArgumentException");

        number++;
        object[][] letters =
        {
            new object[] { "a", "b", "c" },
            new object[] { "d", "e", "f" },
            new object[] { "g", "h", "i" },
        };
        object[][] numbers =
        {
            new object[] { 0, 0, 0 },
            new object[] { 0, 0, 0 },
            new object[] { 0, 0, 0 },
        };
        Check(number, CrosswordGridValidator.IsValidCrossword(letters) && CrosswordGridValidator.IsValidCrossword(numbers),
            "any non-'#' cell is white, so letters or numbers work too");

        number++;
        JavaRandom rng = new JavaRandom(157);
        List<string> badGrids = new List<string>();
        int validCount = 0;
        int invalidCount = 0;
        for (int round = 0; round < 4000; round++)
        {
            int n = 1 + rng.NextInt(8);
            char[][] randomGrid = new char[n][];
            for (int r = 0; r < n; r++)
            {
                randomGrid[r] = new char[n];
                for (int c = 0; c < n; c++)
                {
                    randomGrid[r][c] = rng.NextDouble() < 0.15 ? CrosswordGridValidator.Black : '.';
                }
            }
            if (rng.NextDouble() < 0.8)                                  // make it symmetric most of the time
            {
                for (int r = 0; r < n; r++)
                {
                    for (int c = 0; c < n; c++)
                    {
                        randomGrid[n - 1 - r][n - 1 - c] = randomGrid[r][c];
                    }
                }
            }
            bool randomResult = CrosswordGridValidator.IsValidCrossword(randomGrid);
            if (randomResult)
            {
                validCount++;
            }
            else
            {
                invalidCount++;
            }
            if (randomResult != CrosswordGridValidator.IsValidCrosswordByWords(randomGrid))
            {
                List<string> rowTexts = new List<string>();
                foreach (char[] row in randomGrid)
                {
                    rowTexts.Add(new string(row));
                }
                badGrids.Add("[" + string.Join(", ", rowTexts) + "]");
            }
        }
        bool ok = badGrids.Count == 0 && validCount > 100 && invalidCount > 100;
        string badText = badGrids.Count == 0 ? "[]" : "[" + badGrids[0] + "]";
        Check(number, ok, $"4000 seeded random grids match the word-extraction oracle ({validCount} valid, {invalidCount} invalid) | Bad: {badText}");

        return failures > 0 ? 1 : 0;
    }
}
