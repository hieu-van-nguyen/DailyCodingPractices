/*
 * This question was asked by Zillow.
 *
 * You are given a 2-d matrix where each cell represents number of coins in
 * that cell. Assuming we start at matrix[0][0], and can only move right or
 * down, find the maximum number of coins you can collect by the bottom
 * right corner.
 *
 * For example, in this matrix
 *
 * 0 3 1 1
 * 2 0 0 4
 * 1 5 3 1
 *
 * The most we can collect is 0 + 2 + 1 + 5 + 3 + 1 = 12 coins.
 */

#nullable enable

using System;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_MaxCoinsPath;

public static class MaxCoinsPath
{
    /// <summary>
    /// The best total for reaching a cell is that cell's coins plus the better of the totals for the cell above and
    /// the cell to the left (the only two cells you can arrive from). A single rolling row is enough because each
    /// row depends only on the previous one. The input matrix is not modified. An empty matrix (or one whose first
    /// row is empty) gives 0. Totals are accumulated in a long.
    ///
    /// Time Complexity: O(rows * cols)
    /// Space Complexity: O(cols)
    /// </summary>
    public static long MaxCoins(int[][] matrix)
    {
        if (matrix.Length == 0 || matrix[0].Length == 0)
        {
            return 0;
        }
        int cols = matrix[0].Length;
        long[] best = new long[cols];
        for (int r = 0; r < matrix.Length; r++)
        {
            int[] row = matrix[r];
            for (int c = 0; c < cols; c++)
            {
                if (r == 0 && c == 0)
                {
                    best[c] = row[c];
                }
                else if (r == 0)
                {
                    best[c] = best[c - 1] + row[c];
                }
                else if (c == 0)
                {
                    best[c] = best[c] + row[c];
                }
                else
                {
                    best[c] = Math.Max(best[c], best[c - 1]) + row[c];
                }
            }
        }
        return best[cols - 1];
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

    private static string FmtRow(int[] row)
    {
        return "[" + string.Join(", ", row) + "]";
    }

    private static string FmtMatrix(int[][] matrix)
    {
        return "[" + string.Join(", ", matrix.Select(FmtRow)) + "]";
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

        int[][][] matrices = new int[][][]
        {
            new int[][] { new[] { 0, 3, 1, 1 }, new[] { 2, 0, 0, 4 }, new[] { 1, 5, 3, 1 } },
            new int[][] { new[] { 5 } },
            new int[][] { new[] { 1, 2, 3 } },                          // single row
            new int[][] { new[] { 1 }, new[] { 2 }, new[] { 3 } },      // single column
            new int[][] { },
            new int[][] { new[] { 0, 0 }, new[] { 0, 0 } },
            new int[][] { new[] { 1, 2 }, new[] { 5, 1 } },             // down-then-right beats right-then-down
        };
        long[] expecteds = { 12, 5, 6, 6, 0, 0, 7 };

        int testNumber = 0;
        for (int i = 0; i < matrices.Length; i++)
        {
            testNumber++;
            long result = MaxCoinsPath.MaxCoins(matrices[i]);
            Check(testNumber, result == expecteds[i], $"matrix={FmtMatrix(matrices[i])} | Expected: "
                    + $"{expecteds[i]}, Got: {result}");
        }

        testNumber++;
        int[][] matrix = new int[][] { new[] { 0, 3, 1, 1 }, new[] { 2, 0, 0, 4 }, new[] { 1, 5, 3, 1 } };
        int[][] snapshot = new int[matrix.Length][];
        for (int i = 0; i < matrix.Length; i++)
        {
            snapshot[i] = (int[])matrix[i].Clone();
        }
        MaxCoinsPath.MaxCoins(matrix);
        Check(testNumber, DeepEquals(matrix, snapshot), "input matrix is not modified");

        testNumber++;
        int[][] huge = new int[][] { new[] { int.MaxValue, int.MaxValue }, new[] { int.MaxValue, int.MaxValue } };
        Check(testNumber, MaxCoinsPath.MaxCoins(huge) == 3L * int.MaxValue,
                $"totals beyond the int range are accumulated in a long | Got: {MaxCoinsPath.MaxCoins(huge)}");

        return failures > 0 ? 1 : 0;
    }
}
