/*
 * This problem was asked by Amazon.
 *
 * Given a N by M matrix of numbers, print out the matrix in a clockwise
 * spiral.
 *
 * For example, given the following matrix:
 *
 * [[1,  2,  3,  4,  5],
 *  [6,  7,  8,  9,  10],
 *  [11, 12, 13, 14, 15],
 *  [16, 17, 18, 19, 20]]
 *
 * You should print out the following:
 *
 * 1
 * 2
 * 3
 * 4
 * 5
 * 10
 * 15
 * 20
 * 19
 * 18
 * 17
 * 16
 * 11
 * 6
 * 7
 * 8
 * 9
 * 14
 * 13
 * 12
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_SpiralMatrixPrint;

public static class SpiralMatrixPrint
{
    /// <summary>
    /// Maintain four shrinking boundaries (top, bottom, left, right). Traverse the current top row
    /// left-to-right, the current right column top-to-bottom, the current bottom row right-to-left, and the
    /// current left column bottom-to-top, then shrink each boundary inward by one and repeat until the
    /// boundaries cross.
    /// <para>Returns the values in spiral order as a list (printing them one per line is then trivial). A matrix
    /// with no rows or empty rows gives an empty list. All rows are assumed to have the same length as the
    /// first row (a shorter row would raise <see cref="IndexOutOfRangeException"/>).</para>
    /// <para>Time Complexity: O(n * m)</para>
    /// <para>Space Complexity: O(n * m) for the output list (O(1) extra otherwise)</para>
    /// </summary>
    public static List<int> SpiralOrder(int[][] matrix)
    {
        List<int> result = new List<int>();
        if (matrix.Length == 0 || matrix[0].Length == 0)
        {
            return result;
        }

        int top = 0;
        int bottom = matrix.Length - 1;
        int left = 0;
        int right = matrix[0].Length - 1;

        while (top <= bottom && left <= right)
        {
            for (int c = left; c <= right; c++)
            {
                result.Add(matrix[top][c]);
            }
            top++;

            for (int r = top; r <= bottom; r++)
            {
                result.Add(matrix[r][right]);
            }
            right--;

            if (top <= bottom)
            {
                for (int c = right; c >= left; c--)
                {
                    result.Add(matrix[bottom][c]);
                }
                bottom--;
            }

            if (left <= right)
            {
                for (int r = bottom; r >= top; r--)
                {
                    result.Add(matrix[r][left]);
                }
                left++;
            }
        }

        return result;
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] matrix =
        {
            new int[] {1, 2, 3, 4, 5},
            new int[] {6, 7, 8, 9, 10},
            new int[] {11, 12, 13, 14, 15},
            new int[] {16, 17, 18, 19, 20},
        };
        List<int> expected = new List<int> {1, 2, 3, 4, 5, 10, 15, 20, 19, 18, 17, 16, 11, 6, 7, 8, 9, 14, 13, 12};
        List<int> result = SpiralMatrixPrint.SpiralOrder(matrix);
        Check(1, result.SequenceEqual(expected), $"4x5 matrix | Expected: {Fmt(expected)}, Got: {Fmt(result)}");

        int[][] square = {new int[] {1, 2}, new int[] {3, 4}};
        List<int> result2 = SpiralMatrixPrint.SpiralOrder(square);
        Check(2, result2.SequenceEqual(new List<int> {1, 2, 4, 3}), $"2x2 matrix | Expected: [1, 2, 4, 3], Got: {Fmt(result2)}");

        int[][] singleRow = {new int[] {1, 2, 3}};
        List<int> result3 = SpiralMatrixPrint.SpiralOrder(singleRow);
        Check(3, result3.SequenceEqual(new List<int> {1, 2, 3}), $"Single row | Expected: [1, 2, 3], Got: {Fmt(result3)}");

        int[][] singleCol = {new int[] {1}, new int[] {2}, new int[] {3}};
        List<int> result4 = SpiralMatrixPrint.SpiralOrder(singleCol);
        Check(4, result4.SequenceEqual(new List<int> {1, 2, 3}), $"Single column | Expected: [1, 2, 3], Got: {Fmt(result4)}");

        List<int> result5 = SpiralMatrixPrint.SpiralOrder(new int[0][]);
        Check(5, result5.Count == 0, $"Empty matrix | Expected: [], Got: {Fmt(result5)}");

        return failures > 0 ? 1 : 0;
    }
}
