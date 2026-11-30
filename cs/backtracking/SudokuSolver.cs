/*
 * This problem was asked by Dropbox.
 *
 * Sudoku is a puzzle where you're given a partially-filled 9 by 9 grid with
 * digits. The objective is to fill the grid with the constraint that every
 * row, column, and box (3 by 3 subgrid) must contain all of the digits
 * from 1 to 9.
 *
 * Implement an efficient sudoku solver.
 */

#nullable enable
using System;
using System.Globalization;
using System.Linq;

namespace Dcp_backtracking_SudokuSolver;

public static class SudokuSolver
{
    /// <summary>True if placing digit at (row, col) does not clash with its row, column, or 3x3 box.</summary>
    public static bool IsValidPlacement(int[][] board, int row, int col, int digit)
    {
        for (int i = 0; i < 9; i++)
        {
            if (board[row][i] == digit || board[i][col] == digit)
            {
                return false;
            }
        }

        int boxRow = 3 * (row / 3);
        int boxCol = 3 * (col / 3);
        for (int r = boxRow; r < boxRow + 3; r++)
        {
            for (int c = boxCol; c < boxCol + 3; c++)
            {
                if (board[r][c] == digit)
                {
                    return false;
                }
            }
        }

        return true;
    }

    /// <summary>
    /// Backtracking: find the next empty cell (0), try each digit 1-9 that doesn't violate the row/column/box
    /// constraint, recurse, and undo on failure. Mutates board in place and returns true if a full
    /// solution was found, false if the puzzle is unsolvable (the board is then back to its original contents).
    ///
    /// Time Complexity: O(9^m) worst case, where m is the number of empty cells (pruned heavily in practice
    /// by the constraint check)
    /// Space Complexity: O(m) recursion depth
    /// </summary>
    public static bool SolveSudoku(int[][] board)
    {
        for (int row = 0; row < 9; row++)
        {
            for (int col = 0; col < 9; col++)
            {
                if (board[row][col] == 0)
                {
                    for (int digit = 1; digit <= 9; digit++)
                    {
                        if (IsValidPlacement(board, row, col, digit))
                        {
                            board[row][col] = digit;
                            if (SolveSudoku(board))
                            {
                                return true;
                            }
                            board[row][col] = 0;
                        }
                    }
                    return false;
                }
            }
        }
        return true;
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

    private static readonly int[] OneToNine = { 1, 2, 3, 4, 5, 6, 7, 8, 9 };

    // Java prints booleans as true/false.
    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    private static bool IsOneToNine(int[] values)
    {
        int[] sorted = (int[])values.Clone();
        Array.Sort(sorted);
        return sorted.SequenceEqual(OneToNine);
    }

    private static bool RowsValid(int[][] board)
    {
        foreach (int[] row in board)
        {
            if (!IsOneToNine(row))
            {
                return false;
            }
        }
        return true;
    }

    private static bool ColsValid(int[][] board)
    {
        for (int col = 0; col < 9; col++)
        {
            int[] column = new int[9];
            for (int row = 0; row < 9; row++)
            {
                column[row] = board[row][col];
            }
            if (!IsOneToNine(column))
            {
                return false;
            }
        }
        return true;
    }

    private static bool BoxesValid(int[][] board)
    {
        for (int boxRow = 0; boxRow < 9; boxRow += 3)
        {
            for (int boxCol = 0; boxCol < 9; boxCol += 3)
            {
                int[] box = new int[9];
                int k = 0;
                for (int r = boxRow; r < boxRow + 3; r++)
                {
                    for (int c = boxCol; c < boxCol + 3; c++)
                    {
                        box[k++] = board[r][c];
                    }
                }
                if (!IsOneToNine(box))
                {
                    return false;
                }
            }
        }
        return true;
    }

    private static int[][] CopyOf(int[][] board)
    {
        int[][] copy = new int[board.Length][];
        for (int i = 0; i < board.Length; i++)
        {
            copy[i] = (int[])board[i].Clone();
        }
        return copy;
    }

    // Arrays.deepEquals for a jagged int[][].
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

        int[][] puzzle =
        {
            new[] { 5, 3, 0, 0, 7, 0, 0, 0, 0 },
            new[] { 6, 0, 0, 1, 9, 5, 0, 0, 0 },
            new[] { 0, 9, 8, 0, 0, 0, 0, 6, 0 },
            new[] { 8, 0, 0, 0, 6, 0, 0, 0, 3 },
            new[] { 4, 0, 0, 8, 0, 3, 0, 0, 1 },
            new[] { 7, 0, 0, 0, 2, 0, 0, 0, 6 },
            new[] { 0, 6, 0, 0, 0, 0, 2, 8, 0 },
            new[] { 0, 0, 0, 4, 1, 9, 0, 0, 5 },
            new[] { 0, 0, 0, 0, 8, 0, 0, 7, 9 },
        };
        int[][] board = CopyOf(puzzle);
        bool solved = SudokuSolver.SolveSudoku(board);
        bool valid = solved && RowsValid(board) && ColsValid(board) && BoxesValid(board);
        Check(1, valid, "Solvable puzzle | SolveSudoku returned true and all rows/cols/boxes contain 1-9");

        bool givensPreserved = true;
        for (int r = 0; r < 9; r++)
        {
            for (int c = 0; c < 9; c++)
            {
                givensPreserved &= puzzle[r][c] == 0 || puzzle[r][c] == board[r][c];
            }
        }
        Check(2, givensPreserved, "Original givens preserved in solved board");

        int[][] complete =
        {
            new[] { 5, 3, 4, 6, 7, 8, 9, 1, 2 },
            new[] { 6, 7, 2, 1, 9, 5, 3, 4, 8 },
            new[] { 1, 9, 8, 3, 4, 2, 5, 6, 7 },
            new[] { 8, 5, 9, 7, 6, 1, 4, 2, 3 },
            new[] { 4, 2, 6, 8, 5, 3, 7, 9, 1 },
            new[] { 7, 1, 3, 9, 2, 4, 8, 5, 6 },
            new[] { 9, 6, 1, 5, 3, 7, 2, 8, 4 },
            new[] { 2, 8, 7, 4, 1, 9, 6, 3, 5 },
            new[] { 3, 4, 5, 2, 8, 6, 1, 7, 9 },
        };
        int[][] completeCopy = CopyOf(complete);
        bool result3 = SudokuSolver.SolveSudoku(completeCopy);
        Check(3, result3 && DeepEquals(completeCopy, complete),
            "Already-complete valid board | Expected: true unchanged, Got: " + B(result3));

        int[][] unsolvable = CopyOf(puzzle);
        unsolvable[0][1] = 5; // row 0 already has a 5 at column 0 -> contradiction
        bool result4 = SudokuSolver.SolveSudoku(unsolvable);
        Check(4, !result4, "Unsolvable puzzle | Expected: false, Got: " + B(result4));

        return failures > 0 ? 1 : 0;
    }
}
