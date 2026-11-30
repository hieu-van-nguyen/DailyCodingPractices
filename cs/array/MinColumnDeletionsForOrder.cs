/*
 * This problem was asked by Google.
 *
 * You are given an N by M 2D matrix of lowercase letters. Determine the
 * minimum number of columns that can be removed to ensure that each row is
 * ordered from top to bottom lexicographically. That is, the letter at
 * each column is lexicographically later as you go down each row. It does
 * not matter whether each row itself is ordered lexicographically.
 *
 * For example, given the following table:
 *
 * cba
 * daf
 * ghi
 *
 * This is not ordered because of the a in the center. We can remove the
 * second column to make it ordered:
 *
 * ca
 * df
 * gi
 *
 * So your function should return 1, since we only needed to remove 1
 * column.
 *
 * As another example, given the following table:
 *
 * abcdef
 *
 * Your function should return 0, since the rows are already ordered
 * (there's only one row).
 *
 * As another example, given the following table:
 *
 * zyx
 * wvu
 * tsr
 *
 * Your function should return 3, since we would need to remove all the
 * columns to order it.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_MinColumnDeletionsForOrder;

public static class MinColumnDeletionsForOrder
{
    /// <summary>
    /// Each column is independent: a column survives only if, reading it top to bottom, every consecutive pair of
    /// rows is non-decreasing (rows[r][col] &lt;= rows[r + 1][col]). Any column that violates
    /// this at even one row boundary must be removed. (This is a per-column check, not a whole-row lexicographic
    /// comparison -- the given examples' first two rows can already compare as sorted strings while an individual
    /// column still goes backwards.)
    ///
    /// The matrix is given as an array of equal-length strings (one per row). Zero or one row needs no deletions.
    /// Rows shorter than the first row cause an IndexOutOfRangeException, as the Python version raises
    /// an IndexError.
    ///
    /// Time Complexity: O(rows * cols)
    /// Space Complexity: O(1)
    /// </summary>
    public static int MinColumnDeletions(string[] rows)
    {
        if (rows.Length <= 1)
        {
            return 0;
        }

        int numCols = rows[0].Length;
        int removals = 0;

        for (int col = 0; col < numCols; col++)
        {
            for (int r = 0; r < rows.Length - 1; r++)
            {
                if (rows[r][col] > rows[r + 1][col])
                {
                    removals++;
                    break;
                }
            }
        }

        return removals;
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[][] inputs =
        {
            new string[] { "cba", "daf", "ghi" },
            new string[] { "abcdef" },
            new string[] { "zyx", "wvu", "tsr" },
            new string[] { "ab", "cd", "ef" },   // already fully ordered
            new string[0],
        };
        int[] expected = { 1, 0, 3, 0, 0 };

        for (int i = 0; i < inputs.Length; i++)
        {
            int result = MinColumnDeletionsForOrder.MinColumnDeletions(inputs[i]);
            Check(i + 1, result == expected[i],
                $"rows={Fmt(inputs[i])} | Expected: {expected[i]}, Got: {result}");
        }

        return failures > 0 ? 1 : 0;
    }
}
