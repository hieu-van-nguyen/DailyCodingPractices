/*
 * This problem was asked by Coursera.
 *
 * Given a 2D board of characters and a word, find if the word exists in
 * the grid.
 *
 * The word can be constructed from letters of sequentially adjacent cell,
 * where "adjacent" cells are those horizontally or vertically neighboring.
 * The same letter cell may not be used more than once.
 *
 * For example, given the following board:
 *
 * [
 *   ['A','B','C','E'],
 *   ['S','F','C','S'],
 *   ['A','D','E','E']
 * ]
 *
 * exists(board, "ABCCED") returns true, exists(board, "SEE") returns true,
 * exists(board, "ABCB") returns false.
 *
 * (Unlike `WordSearchStraightLines`'s p63 -- which only allows
 * straight left-to-right/top-to-bottom runs -- this version allows the
 * path to turn in any of the 4 directions at each step, and explicitly
 * forbids revisiting the same cell within one path.)
 */

#nullable enable
using System;
using System.Globalization;
using System.Linq;

namespace Dcp_backtracking_WordSearchGrid;

public static class WordSearchGrid
{
    private static readonly int[][] Directions =
    {
        new[] { 1, 0 }, new[] { -1, 0 }, new[] { 0, 1 }, new[] { 0, -1 },
    };

    /// <summary>
    /// Backtracking DFS from every starting cell: at each step, try extending the current path to each of the 4
    /// neighboring cells that matches the next required letter and hasn't been used yet in this path. Mark a
    /// cell visited by temporarily overwriting it (and restore it on backtrack) rather than a separate visited
    /// set, which is O(1) extra space per step instead of O(path length). The board is therefore modified
    /// temporarily but is identical again when the method returns. An empty word is always found; an empty
    /// board never contains a non-empty word. The marker character is '#', so a word containing '#' is not
    /// supported.
    ///
    /// Time Complexity: O(rows * cols * 4^L), where L is the word length
    /// Space Complexity: O(L) recursion depth
    /// </summary>
    public static bool Exists(char[][] board, string word)
    {
        if (word.Length == 0)
        {
            return true;
        }
        if (board.Length == 0 || board[0].Length == 0)
        {
            return false;
        }

        for (int r = 0; r < board.Length; r++)
        {
            for (int c = 0; c < board[0].Length; c++)
            {
                if (Dfs(board, word, r, c, 0))
                {
                    return true;
                }
            }
        }
        return false;
    }

    private static bool Dfs(char[][] board, string word, int r, int c, int index)
    {
        if (board[r][c] != word[index])
        {
            return false;
        }
        if (index == word.Length - 1)
        {
            return true;
        }

        char original = board[r][c];
        board[r][c] = '#'; // mark visited for this path

        bool found = false;
        foreach (int[] d in Directions)
        {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nr < board.Length && nc >= 0 && nc < board[0].Length
                && Dfs(board, word, nr, nc, index + 1))
            {
                found = true;
                break;
            }
        }

        board[r][c] = original; // restore before returning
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

    // Java prints booleans as true/false.
    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    private static char[][] CopyOf(char[][] board)
    {
        char[][] copy = new char[board.Length][];
        for (int i = 0; i < board.Length; i++)
        {
            copy[i] = (char[])board[i].Clone();
        }
        return copy;
    }

    // Arrays.deepEquals for a jagged char[][].
    private static bool DeepEquals(char[][] a, char[][] b)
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

    // Arrays.deepToString for a jagged char[][]: [[A, B], [C, D]].
    private static string DeepToString(char[][] board)
    {
        return "[" + string.Join(", ", board.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        char[][] board =
        {
            new[] { 'A', 'B', 'C', 'E' },
            new[] { 'S', 'F', 'C', 'S' },
            new[] { 'A', 'D', 'E', 'E' },
        };

        string[] words = { "ABCCED", "SEE", "ABCB", "", "ABCESEEFS" };
        // "ABCB" would need to reuse the 'B' cell -- not allowed
        bool[] expected = { true, true, false, true, false };
        for (int i = 0; i < words.Length; i++)
        {
            bool result = WordSearchGrid.Exists(CopyOf(board), words[i]);
            Check(i + 1, result == expected[i],
                "word='" + words[i] + "' | Expected: " + B(expected[i]) + ", Got: " + B(result));
        }

        char[][] boardCopy2 = CopyOf(board);
        WordSearchGrid.Exists(boardCopy2, "ABCCED");
        Check(6, DeepEquals(boardCopy2, board), "Board restored after search | Got: " + DeepToString(boardCopy2));

        return failures > 0 ? 1 : 0;
    }
}
