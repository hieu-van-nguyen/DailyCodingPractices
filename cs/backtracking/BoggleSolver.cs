/*
 * This problem was asked by Facebook.
 *
 * Boggle is a game played on a 4 x 4 grid of letters. The goal is to find
 * as many words as possible that can be formed by a sequence of adjacent
 * letters in the grid, using each cell at most once. Given a game board and
 * a dictionary of valid words, implement a Boggle solver.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_backtracking_BoggleSolver;

public static class BoggleSolver
{
    private static readonly int[][] NEIGHBOURS =
    {
        new int[] {-1, -1}, new int[] {-1, 0}, new int[] {-1, 1}, new int[] {0, -1},
        new int[] {0, 1}, new int[] {1, -1}, new int[] {1, 0}, new int[] {1, 1},
    };

    private sealed class TrieNode
    {
        public readonly Dictionary<char, TrieNode> Children = new Dictionary<char, TrieNode>();
        public string? Word;   // non-null when a dictionary word ends here
    }

    private static bool[][] NewGrid(int rows, int columns)
    {
        bool[][] grid = new bool[rows][];
        for (int r = 0; r < rows; r++)
        {
            grid[r] = new bool[columns];
        }
        return grid;
    }

    /// <summary>
    /// Build a trie of the dictionary, then run a depth-first search from every cell. The trie is what makes this
    /// fast: a path is abandoned the moment its letters are no longer a prefix of any dictionary word, instead of
    /// exploring every possible path. Adjacent means any of the 8 surrounding cells (diagonals included, as in real
    /// Boggle), a cell is used at most once per word (marked while on the current path), and each distinct word is
    /// reported once however many paths spell it.
    ///
    /// board is an array of equal-length strings (any rectangular size; a ragged board throws
    /// ArgumentException). Words shorter than minLength are ignored (real Boggle uses 3;
    /// the default of 1 in the overload without it leaves the dictionary in charge). Empty words are never found.
    /// The result is a sorted list.
    ///
    /// Time Complexity: O(cells * 8^L) in the worst case for the longest word length L, but pruned heavily by
    /// the trie in practice
    /// Space Complexity: O(total dictionary letters + L)
    /// </summary>
    public static List<string> SolveBoggle(string[] board, IEnumerable<string> dictionary, int minLength)
    {
        return SolveBoggle(ToGrid(board), dictionary, minLength);
    }

    public static List<string> SolveBoggle(string[] board, IEnumerable<string> dictionary)
    {
        return SolveBoggle(board, dictionary, 1);
    }

    /// <summary>Same as the string[] version, for a board given as a grid of single letters.</summary>
    public static List<string> SolveBoggle(char[][] board, IEnumerable<string> dictionary, int minLength)
    {
        TrieNode root = new TrieNode();
        foreach (string word in dictionary)
        {
            if (word.Length > 0 && word.Length >= minLength)
            {
                TrieNode node = root;
                for (int i = 0; i < word.Length; i++)
                {
                    if (!node.Children.TryGetValue(word[i], out TrieNode? next))
                    {
                        next = new TrieNode();
                        node.Children[word[i]] = next;
                    }
                    node = next;
                }
                node.Word = word;
            }
        }

        int rows = board.Length;
        int columns = rows > 0 ? board[0].Length : 0;
        foreach (char[] row in board)
        {
            if (row.Length != columns)
            {
                throw new ArgumentException("all board rows must have the same length");
            }
        }
        SortedSet<string> found = new SortedSet<string>(StringComparer.Ordinal);
        bool[][] onPath = NewGrid(rows, columns);
        for (int r = 0; r < rows; r++)
        {
            for (int c = 0; c < columns; c++)
            {
                Search(board, onPath, found, r, c, root);
            }
        }
        return new List<string>(found);
    }

    public static List<string> SolveBoggle(char[][] board, IEnumerable<string> dictionary)
    {
        return SolveBoggle(board, dictionary, 1);
    }

    private static void Search(char[][] board, bool[][] onPath, SortedSet<string> found, int r, int c, TrieNode node)
    {
        if (!node.Children.TryGetValue(board[r][c], out TrieNode? child))
        {
            return;
        }
        if (child.Word != null)
        {
            found.Add(child.Word);
        }
        onPath[r][c] = true;
        foreach (int[] d in NEIGHBOURS)
        {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nr < board.Length && nc >= 0 && nc < board[0].Length && !onPath[nr][nc])
            {
                Search(board, onPath, found, nr, nc, child);
            }
        }
        onPath[r][c] = false;
    }

    private static char[][] ToGrid(string[] board)
    {
        char[][] grid = new char[board.Length][];
        for (int i = 0; i < board.Length; i++)
        {
            grid[i] = board[i].ToCharArray();
        }
        return grid;
    }

    /// <summary>Independent oracle: is this one word spelled by some path? (Plain DFS per word, no trie.)</summary>
    public static bool WordOnBoard(char[][] board, string word)
    {
        if (word.Length == 0)
        {
            return false;
        }
        bool[][] used = NewGrid(board.Length, board.Length == 0 ? 0 : board[0].Length);
        for (int r = 0; r < board.Length; r++)
        {
            for (int c = 0; c < board[0].Length; c++)
            {
                if (Extend(board, word, used, r, c, 0))
                {
                    return true;
                }
            }
        }
        return false;
    }

    public static bool WordOnBoard(string[] board, string word)
    {
        return WordOnBoard(ToGrid(board), word);
    }

    private static bool Extend(char[][] board, string word, bool[][] used, int r, int c, int index)
    {
        if (board[r][c] != word[index])
        {
            return false;
        }
        if (index == word.Length - 1)
        {
            return true;
        }
        used[r][c] = true;
        bool result = false;
        foreach (int[] d in NEIGHBOURS)
        {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nr < board.Length && nc >= 0 && nc < board[0].Length && !used[nr][nc]
                    && Extend(board, word, used, nr, nc, index + 1))
            {
                result = true;
                break;
            }
        }
        used[r][c] = false;
        return result;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Addend = 0xBL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + Addend) & Mask;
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
            return (int)((bound * (long)r) >> 31);
        }
        int u = r;
        r = u % bound;
        while (unchecked(u - r + m) < 0)
        {
            u = Next(31);
            r = u % bound;
        }
        return r;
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

    // Java List/Set toString: [a, b, c]
    private static string Fmt(IEnumerable<string> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static string RandomWord(JavaRandom rng, int length)
    {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++)
        {
            sb.Append("abc"[rng.NextInt(3)]);
        }
        return sb.ToString();
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] board =
        {
            "oaan",
            "etae",
            "ihkr",
            "iflv",
        };

        List<string> result = BoggleSolver.SolveBoggle(board, new List<string> {"oath", "pea", "eat", "rain"});
        Check(1, result.SequenceEqual(new List<string> {"eat", "oath"}),
                "4x4 board, two of four words are on it | Expected: [eat, oath], Got: " + Fmt(result));

        result = BoggleSolver.SolveBoggle(board, new List<string> {"tat"});
        Check(2, result.Count == 0, "a cell cannot be reused (there is only one t) | Got: " + Fmt(result));

        result = BoggleSolver.SolveBoggle(board, new List<string> {"aaa", "aaaa"});
        Check(3, result.SequenceEqual(new List<string> {"aaa"}),
                "three mutually adjacent a's allow aaa but not aaaa | Got: " + Fmt(result));

        result = BoggleSolver.SolveBoggle(board, new List<string> {"oath", "oath", "oa"});
        Check(4, result.SequenceEqual(new List<string> {"oa", "oath"}),
                "duplicates reported once; a word and its prefix both count | Got: " + Fmt(result));

        result = BoggleSolver.SolveBoggle(board, new List<string> {"oa", "oath", "eat"}, 3);
        Check(5, result.SequenceEqual(new List<string> {"eat", "oath"}), "minLength=3 drops 'oa' | Got: " + Fmt(result));

        Check(6, BoggleSolver.SolveBoggle(new string[0], new List<string> {"a"}).Count == 0
                && BoggleSolver.SolveBoggle(board, new List<string>()).Count == 0,
                "empty board or empty dictionary");

        char[][] twoByTwo = { new char[] {'a', 'b'}, new char[] {'c', 'd'} };
        result = BoggleSolver.SolveBoggle(twoByTwo, new List<string> {"abdc", "acdb", "ad", "ac", "bc", "abcd"});
        Check(7, result.SequenceEqual(new List<string> {"abcd", "abdc", "ac", "acdb", "ad", "bc"}),
                "2x2 board: every cell is adjacent to every other, diagonals included | Got: " + Fmt(result));

        JavaRandom rng = new JavaRandom(46);
        List<string> bad = new List<string>();
        for (int round = 0; round < 200; round++)
        {
            int rows = 1 + rng.NextInt(4);
            int columns = 1 + rng.NextInt(4);
            string[] grid = new string[rows];
            for (int r = 0; r < rows; r++)
            {
                grid[r] = RandomWord(rng, columns);
            }
            // insertion-ordered set (Java LinkedHashSet)
            List<string> words = new List<string>();
            HashSet<string> wordSet = new HashSet<string>(StringComparer.Ordinal);
            for (int i = 0; i < 12; i++)
            {
                string candidate = RandomWord(rng, 1 + rng.NextInt(5));
                if (wordSet.Add(candidate))
                {
                    words.Add(candidate);
                }
            }
            SortedSet<string> expected = new SortedSet<string>(StringComparer.Ordinal);
            foreach (string w in words)
            {
                if (BoggleSolver.WordOnBoard(grid, w))
                {
                    expected.Add(w);
                }
            }
            if (!BoggleSolver.SolveBoggle(grid, words).SequenceEqual(new List<string>(expected)))
            {
                bad.Add(Fmt(grid) + " " + Fmt(words));
            }
        }
        Check(8, bad.Count == 0, "200 seeded random boards match a per-word DFS oracle | Bad: "
                + (bad.Count == 0 ? "[]" : bad[0]));

        return failures > 0 ? 1 : 0;
    }
}
