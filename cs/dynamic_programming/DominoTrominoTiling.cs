/*
 * This problem was asked by Wayfair.
 *
 * You are given a 2 x N board, and instructed to completely cover the board
 * with the following shapes:
 *
 * Dominoes, or 2 x 1 rectangles.
 * Trominoes, or L-shapes.
 * For example, if N = 4, here is one possible configuration, where A is a
 * domino, and B and C are trominoes.
 *
 * A B B C
 * A B C C
 * Given an integer N, determine in how many ways this task is possible.
 */

#nullable enable
using System;
using System.Globalization;
using System.Numerics;
using System.Text;

namespace Dcp_dynamic_programming_DominoTrominoTiling;

public static class DominoTrominoTiling
{
    /// <summary>
    /// Let f(n) be the number of ways to tile a 2 x n board (dominoes may lie flat or upright, trominoes may be
    /// turned any of four ways; the letters A, B, C in the prompt are only labels, so tilings that differ just in
    /// the naming are the same). Look at the leftmost column:
    /// - an upright domino covers it: f(n - 1) ways for the rest;
    /// - two flat dominoes cover the first two columns: f(n - 2);
    /// - otherwise a tromino covers it. Its extra cell sticks into column 2, and the cell next to that extra
    ///   cell can only be filled by a flat domino sticking out further (or by a closing tromino). The forced shape
    ///   is: a tromino, then k &gt;= 0 staggered flat dominoes, then a closing tromino, which fills a 2 x (k + 3)
    ///   block in exactly 2 ways (the mirror image), leaving f(n - 3 - k): 2 * (f(n-3) + ... + f(0)).
    /// So f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)). Subtracting that same formula written for n - 1
    /// collapses it to f(n) = 2 * f(n - 1) + f(n - 3), f(0) = 1, f(1) = 1, f(2) = 2, giving 1, 2, 5, 11, 24, 53,
    /// 117, ... for n = 1, 2, 3, ...; the prompt's board has f(4) = 11 tilings.
    ///
    /// n = 0 (an empty board) has exactly one tiling; negative n throws ArgumentException.
    /// Results are exact big integers.
    ///
    /// Time Complexity: O(n) big-integer additions
    /// Space Complexity: O(1) big integers
    /// </summary>
    public static BigInteger CountTilings(int n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must not be negative");
        }
        BigInteger a = BigInteger.One;                      // f(0)
        BigInteger b = BigInteger.One;                      // f(1)
        BigInteger c = new BigInteger(2);                   // f(2)
        if (n < 3)
        {
            return n == 0 ? a : n == 1 ? b : c;
        }
        for (int i = 3; i <= n; i++)
        {
            BigInteger next = (c << 1) + a;
            a = b;
            b = c;
            c = next;
        }
        return c;
    }

    /// <summary>The pieces as lists of {row, column} cells.</summary>
    private static readonly int[][][] Pieces =
    {
        new int[][] { new[] { 0, 0 }, new[] { 1, 0 } },                             // upright domino
        new int[][] { new[] { 0, 0 }, new[] { 0, 1 } },                             // flat domino (one shape: the row it lies in is decided by the position)
        new int[][] { new[] { 0, 0 }, new[] { 0, 1 }, new[] { 1, 0 } },             // L-trominoes in all four turnings
        new int[][] { new[] { 0, 0 }, new[] { 0, 1 }, new[] { 1, 1 } },
        new int[][] { new[] { 0, 0 }, new[] { 1, 0 }, new[] { 1, 1 } },
        new int[][] { new[] { 0, 1 }, new[] { 1, 0 }, new[] { 1, 1 } },
    };

    /// <summary>
    /// Independent oracle: backtracking over the actual board. Take the first empty cell (scanning column by
    /// column, top before bottom) and try every piece in every position that covers exactly that cell as its
    /// first cell; count the ways to complete the board.
    /// </summary>
    public static long CountTilingsBySearch(int n)
    {
        bool[][] board = new bool[2][];
        board[0] = new bool[n];
        board[1] = new bool[n];
        return Search(board, n);
    }

    private static long Search(bool[][] filled, int n)
    {
        int targetRow = -1;
        int targetCol = -1;
        for (int c = 0; c < n && targetRow < 0; c++)
        {
            for (int r = 0; r < 2; r++)
            {
                if (!filled[r][c])
                {
                    targetRow = r;
                    targetCol = c;
                    break;
                }
            }
        }
        if (targetRow < 0)
        {
            return 1;
        }
        long total = 0;
        foreach (int[][] piece in Pieces)
        {
            int[] anchor = FirstCell(piece);
            int shiftRow = targetRow - anchor[0];
            int shiftCol = targetCol - anchor[1];
            bool fits = true;
            foreach (int[] cell in piece)
            {
                int r = cell[0] + shiftRow;
                int c = cell[1] + shiftCol;
                if (r < 0 || r >= 2 || c < 0 || c >= n || filled[r][c])
                {
                    fits = false;
                    break;
                }
            }
            if (!fits)
            {
                continue;
            }
            foreach (int[] cell in piece)
            {
                filled[cell[0] + shiftRow][cell[1] + shiftCol] = true;
            }
            total += Search(filled, n);
            foreach (int[] cell in piece)
            {
                filled[cell[0] + shiftRow][cell[1] + shiftCol] = false;
            }
        }
        return total;
    }

    /// <summary>The cell with the smallest (column, row).</summary>
    private static int[] FirstCell(int[][] piece)
    {
        int[] best = piece[0];
        foreach (int[] cell in piece)
        {
            if (cell[1] < best[1] || (cell[1] == best[1] && cell[0] < best[0]))
            {
                best = cell;
            }
        }
        return best;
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

    private static BigInteger F(int n)
    {
        return DominoTrominoTiling.CountTilings(n);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        BigInteger result = DominoTrominoTiling.CountTilings(4);
        Check(1, result == new BigInteger(11), $"the prompt's 2 x 4 board | Expected: 11, Got: {result}");

        long[] firstTerms = { 1, 1, 2, 5, 11, 24, 53, 117 };
        StringBuilder sequence = new StringBuilder("[");
        bool termsOk = true;
        for (int n = 0; n <= 10; n++)
        {
            sequence.Append(n > 0 ? ", " : "").Append(F(n).ToString());
            if (n < firstTerms.Length && F(n) != new BigInteger(firstTerms[n]))
            {
                termsOk = false;
            }
        }
        sequence.Append("]");
        Check(2, termsOk, $"the first terms 1, 1, 2, 5, 11, 24, 53, 117 | Got: {sequence}");

        StringBuilder bad = new StringBuilder();
        for (int n = 0; n <= 8; n++)
        {
            if (F(n) != new BigInteger(DominoTrominoTiling.CountTilingsBySearch(n)))
            {
                bad.Append(n).Append(' ');
            }
        }
        Check(3, bad.Length == 0, $"n = 0..8 equals exhaustive placement of every piece on the real board | Bad: {bad}");

        bad = new StringBuilder();
        for (int n = 3; n < 60; n++)
        {
            BigInteger sum = BigInteger.Zero;
            for (int k = 0; k <= n - 3; k++)
            {
                sum += F(k);
            }
            if (F(n) != F(n - 1) + F(n - 2) + (sum << 1))
            {
                bad.Append(n).Append(' ');
            }
        }
        Check(4, bad.Length == 0, $"the closed recurrence agrees with f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)) up to n = 59 | Bad: {bad}");

        Check(5, F(0) == BigInteger.One && F(1) == BigInteger.One && F(2) == new BigInteger(2),
            "tiny boards: an empty board has one tiling, 2 x 1 one, 2 x 2 two (two upright, two flat)");

        BigInteger big = F(1000);
        int bigDigits = big.ToString().Length;
        Check(6, big.CompareTo(BigInteger.Pow(new BigInteger(10), 300)) > 0
                && big == (F(999) << 1) + F(997),
            $"n = 1000 is an exact {bigDigits}-digit integer");

        try
        {
            DominoTrominoTiling.CountTilings(-1);
            Check(7, false, "n = -1 | Expected: ArgumentException");
        }
        catch (ArgumentException)
        {
            Check(7, true, "negative n raises ArgumentException");
        }

        return failures > 0 ? 1 : 0;
    }
}
