/*
 * This problem was asked by Microsoft.
 *
 * Given a 2D matrix of characters and a target word, write a function that
 * returns whether the word can be found in the matrix by going
 * left-to-right, or up-to-down.
 *
 * For example, given the following matrix:
 *
 * [['F', 'A', 'C', 'I'],
 *  ['O', 'B', 'Q', 'P'],
 *  ['A', 'N', 'O', 'B'],
 *  ['M', 'A', 'S', 'S']]
 *
 * and the target word 'FOAM', you should return true, since it's the
 * leftmost column. Similarly, given the target word 'MASS', you should
 * return true, since it's the last row.
 */

#nullable enable
using System;
using System.Globalization;
using System.Text;

namespace Dcp_array_WordSearchStraightLines;

public static class WordSearchStraightLines
{
    /// <summary>
    /// Only two directions are allowed -- left-to-right along a row, or top-to-bottom along a column (no
    /// reverse, no diagonal) -- so the whole matrix reduces to a set of row-strings and column-strings, and the
    /// question becomes a plain substring check against each one.
    ///
    /// Returns false for a matrix with no rows or empty rows. All rows are assumed to have the same
    /// length as the first row (a shorter row would raise IndexOutOfRangeException).
    ///
    /// Time Complexity: O(rows * cols), to build the row/column strings; substring search is linear in
    /// string length
    /// Space Complexity: O(rows * cols), for the row/column strings
    /// </summary>
    public static bool WordSearch(char[][] matrix, string word)
    {
        if (matrix.Length == 0 || matrix[0].Length == 0)
        {
            return false;
        }

        int rows = matrix.Length;
        int cols = matrix[0].Length;

        foreach (char[] row in matrix)
        {
            if (new string(row).Contains(word, StringComparison.Ordinal))
            {
                return true;
            }
        }

        for (int c = 0; c < cols; c++)
        {
            StringBuilder column = new StringBuilder(rows);
            for (int r = 0; r < rows; r++)
            {
                column.Append(matrix[r][c]);
            }
            if (column.ToString().Contains(word, StringComparison.Ordinal))
            {
                return true;
            }
        }

        return false;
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

    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        char[][] matrix =
        {
            new char[] {'F', 'A', 'C', 'I'},
            new char[] {'O', 'B', 'Q', 'P'},
            new char[] {'A', 'N', 'O', 'B'},
            new char[] {'M', 'A', 'S', 'S'},
        };

        string[] words =
        {
            "FOAM",    // leftmost column, top-to-bottom
            "MASS",    // last row, left-to-right
            "ACIP",    // not a contiguous straight run
            "MAOF",    // 'FOAM' spelled backwards -- must NOT match (no reverse)
            "BQ",      // contiguous substring within row 1
            "XYZ",     // not present at all
        };
        bool[] expecteds = {true, true, false, false, true, false};

        for (int i = 0; i < words.Length; i++)
        {
            bool result = WordSearchStraightLines.WordSearch(matrix, words[i]);
            Check(i + 1, result == expecteds[i], "word='" + words[i] + "' | Expected: " + B(expecteds[i]) + ", Got: "
                    + B(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
