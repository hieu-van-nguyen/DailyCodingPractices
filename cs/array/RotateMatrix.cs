/*
 * This problem was asked by Facebook.
 *
 * Given an N by N matrix, rotate it by 90 degrees clockwise.
 *
 * For example, given the following matrix:
 *
 * [[1, 2, 3],
 *  [4, 5, 6],
 *  [7, 8, 9]]
 *
 * you should return:
 *
 * [[7, 4, 1],
 *  [8, 5, 2],
 *  [9, 6, 3]]
 *
 * Follow-up: What if you couldn't use any extra space?
 */

#nullable enable
using System;
using System.Globalization;
using System.Linq;

namespace Dcp_array_RotateMatrix;

public static class RotateMatrix
{
    /// <summary>
    /// With extra space: reading the original column by column from the bottom row up gives each new row
    /// (new[c][r] = old[rows - 1 - r][c]). The input is not modified. Works for any rectangular matrix
    /// (the result is cols x rows); an empty matrix gives an empty matrix.
    /// <para>Throws <see cref="ArgumentException"/> if the rows have different lengths.</para>
    /// <para>Time Complexity: O(n^2)</para>
    /// <para>Space Complexity: O(n^2)</para>
    /// </summary>
    public static int[][] RotateClockwise(int[][] matrix)
    {
        int rows = matrix.Length;
        if (rows == 0)
        {
            return new int[0][];
        }
        int cols = matrix[0].Length;
        foreach (int[] row in matrix)
        {
            if (row.Length != cols)
            {
                throw new ArgumentException("all rows must have the same length");
            }
        }
        int[][] result = new int[cols][];
        for (int c = 0; c < cols; c++)
        {
            result[c] = new int[rows];
        }
        for (int r = 0; r < rows; r++)
        {
            for (int c = 0; c < cols; c++)
            {
                result[c][r] = matrix[rows - 1 - r][c];
            }
        }
        return result;
    }

    /// <summary>
    /// Follow-up, no extra space: rotate one square "ring" at a time. For each position (i, j) on the top edge
    /// of a ring, move four cells around the ring in a cycle (top &lt;- left &lt;- bottom &lt;- right &lt;- top),
    /// using a single temporary variable. Each ring layer is handled independently, working from the outside in.
    /// <para>Mutates <c>matrix</c> and returns it. Throws <see cref="ArgumentException"/> if the matrix is not
    /// square.</para>
    /// <para>Time Complexity: O(n^2)</para>
    /// <para>Space Complexity: O(1)</para>
    /// </summary>
    public static int[][] RotateClockwiseInPlace(int[][] matrix)
    {
        int n = matrix.Length;
        foreach (int[] row in matrix)
        {
            if (row.Length != n)
            {
                throw new ArgumentException("matrix must be square");
            }
        }
        for (int layer = 0; layer < n / 2; layer++)
        {
            int first = layer;
            int last = n - 1 - layer;
            for (int i = first; i < last; i++)
            {
                int offset = i - first;
                int top = matrix[first][i];
                matrix[first][i] = matrix[last - offset][first];             // left   -> top
                matrix[last - offset][first] = matrix[last][last - offset];  // bottom -> left
                matrix[last][last - offset] = matrix[i][last];               // right  -> bottom
                matrix[i][last] = top;                                       // top    -> right
            }
        }
        return matrix;
    }
}

public static class Program
{
    // --- Test Suite ---

    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    private static int[][] CopyOf(int[][] matrix)
    {
        int[][] copy = new int[matrix.Length][];
        for (int i = 0; i < matrix.Length; i++)
        {
            copy[i] = (int[])matrix[i].Clone();
        }
        return copy;
    }

    private static bool DeepEq(int[][] a, int[][] b)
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

    private static string DeepFmt(int[][] matrix)
    {
        return "[" + string.Join(", ", matrix.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][][] matrices =
        {
            new int[][] {new int[] {1, 2, 3}, new int[] {4, 5, 6}, new int[] {7, 8, 9}},
            new int[][] {new int[] {1}},
            new int[][] {new int[] {1, 2}, new int[] {3, 4}},
            new int[0][],
            new int[][]
            {
                new int[] {1, 2, 3, 4}, new int[] {5, 6, 7, 8}, new int[] {9, 10, 11, 12}, new int[] {13, 14, 15, 16},
            },
            new int[][]
            {
                new int[] {1, 2, 3, 4, 5}, new int[] {6, 7, 8, 9, 10}, new int[] {11, 12, 13, 14, 15},
                new int[] {16, 17, 18, 19, 20}, new int[] {21, 22, 23, 24, 25},
            },
        };
        int[][][] expecteds =
        {
            new int[][] {new int[] {7, 4, 1}, new int[] {8, 5, 2}, new int[] {9, 6, 3}},
            new int[][] {new int[] {1}},
            new int[][] {new int[] {3, 1}, new int[] {4, 2}},
            new int[0][],
            new int[][]
            {
                new int[] {13, 9, 5, 1}, new int[] {14, 10, 6, 2}, new int[] {15, 11, 7, 3}, new int[] {16, 12, 8, 4},
            },
            new int[][]
            {
                new int[] {21, 16, 11, 6, 1}, new int[] {22, 17, 12, 7, 2}, new int[] {23, 18, 13, 8, 3},
                new int[] {24, 19, 14, 9, 4}, new int[] {25, 20, 15, 10, 5},
            },
        };

        int number = 0;
        for (int i = 0; i < matrices.Length; i++)
        {
            number++;
            int[][] matrix = matrices[i];
            int[][] snapshot = CopyOf(matrix);
            int[][] result = RotateMatrix.RotateClockwise(matrix);
            bool ok = DeepEq(result, expecteds[i]) && DeepEq(matrix, snapshot);
            Check(number, ok, $"copy version, n={matrix.Length} | Expected: {DeepFmt(expecteds[i])}, Got: {DeepFmt(result)}");
        }

        for (int i = 0; i < matrices.Length; i++)
        {
            number++;
            int[][] target = CopyOf(matrices[i]);
            int[][] result = RotateMatrix.RotateClockwiseInPlace(target);
            bool ok = DeepEq(result, expecteds[i]) && ReferenceEquals(result, target);
            Check(number, ok, $"in-place version, n={matrices[i].Length} (same object returned) | Expected: {DeepFmt(expecteds[i])}, Got: {DeepFmt(result)}");
        }

        // Four quarter-turns must give back the original.
        number++;
        int[][] original = new int[][] {new int[] {1, 2, 3}, new int[] {4, 5, 6}, new int[] {7, 8, 9}};
        int[][] turned = CopyOf(original);
        for (int i = 0; i < 4; i++)
        {
            RotateMatrix.RotateClockwiseInPlace(turned);
        }
        Check(number, DeepEq(turned, original), $"four in-place rotations restore the matrix | Got: {DeepFmt(turned)}");

        return failures > 0 ? 1 : 0;
    }
}
