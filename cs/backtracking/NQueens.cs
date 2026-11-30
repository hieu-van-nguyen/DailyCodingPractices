/*
 * This problem was asked by Microsoft.
 *
 * You have an N by N board. Write a function that, given N, returns the
 * number of possible arrangements of the board where N queens can be placed
 * on the board without threatening each other, i.e. no two queens share the
 * same row, column, or diagonal.
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_backtracking_NQueens;

public static class NQueens
{
    /// <summary>
    /// Backtracking, placing one queen per row. Since no two queens can share a row by construction, only columns
    /// and the two diagonal directions need to be tracked; a queen at (row, col) lies on the diagonal (row - col)
    /// and anti-diagonal (row + col), so a boolean flag array for each gives O(1) conflict checks.
    /// Returns 0 when n &lt;= 0.
    ///
    /// Time Complexity: O(n!) worst case (bounded further by pruning)
    /// Space Complexity: O(n) for the tracking arrays and recursion stack
    /// </summary>
    public static long CountNQueens(int n)
    {
        if (n <= 0)
        {
            return 0;
        }
        bool[] columns = new bool[n];
        bool[] diagonals = new bool[2 * n - 1];
        bool[] antiDiagonals = new bool[2 * n - 1];
        return Backtrack(0, n, columns, diagonals, antiDiagonals);
    }

    private static long Backtrack(int row, int n, bool[] columns, bool[] diagonals, bool[] antiDiagonals)
    {
        if (row == n)
        {
            return 1;
        }
        long count = 0;
        for (int col = 0; col < n; col++)
        {
            int diag = row - col + n - 1; // shifted so the index is non-negative
            int antiDiag = row + col;
            if (columns[col] || diagonals[diag] || antiDiagonals[antiDiag])
            {
                continue;
            }
            columns[col] = true;
            diagonals[diag] = true;
            antiDiagonals[antiDiag] = true;

            count += Backtrack(row + 1, n, columns, diagonals, antiDiagonals);

            columns[col] = false;
            diagonals[diag] = false;
            antiDiagonals[antiDiag] = false;
        }
        return count;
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

        int[][] cases = new int[][]
        {
            new int[] { 1, 1 }, new int[] { 2, 0 }, new int[] { 3, 0 },
            new int[] { 4, 2 }, new int[] { 5, 10 }, new int[] { 8, 92 }
        };
        for (int i = 0; i < cases.Length; i++)
        {
            int n = cases[i][0];
            long expected = cases[i][1];
            long result = NQueens.CountNQueens(n);
            Check(i + 1, result == expected, "n=" + n + " | Expected: " + expected + ", Got: " + result);
        }

        return failures > 0 ? 1 : 0;
    }
}
