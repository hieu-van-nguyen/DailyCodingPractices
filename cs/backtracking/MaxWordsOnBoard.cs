/*
 * This problem was asked by Google.
 *
 * You are given an N by N matrix of random letters and a dictionary of words.
 * Find the maximum number of words that can be packed on the board from the
 * given dictionary.
 *
 * A word is considered to be able to be packed on the board if:
 *
 * - It can be found in the dictionary
 * - It can be constructed from untaken letters by other words found so far on
 *   the board
 * - The letters are adjacent to each other (vertically and horizontally, not
 *   diagonally).
 * - Each tile can be visited only once by any word.
 *
 * For example, given the following dictionary:
 *
 * { 'eat', 'rain', 'in', 'rat' }
 *
 * and matrix:
 *
 * [['e', 'a', 'n'],
 *  ['t', 't', 'i'],
 *  ['a', 'r', 'a']]
 *
 * Your function should return 3, since we can make the words 'eat', 'in', and
 * 'rat' without them touching each other. We could have alternatively made
 * 'eat' and 'rain', but that would be incorrect since that's only 2 words.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;
using System.Text;

namespace Dcp_backtracking_MaxWordsOnBoard;

/// <summary>Minimal port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        unchecked
        {
            seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
            return (int)(seed >>> (48 - bits));
        }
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
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
            {
            }
        }
        return r;
    }
}

public static class MaxWordsOnBoard
{
    private static readonly int[][] DIRECTIONS = new int[][]
    {
        new int[] { 1, 0 }, new int[] { -1, 0 }, new int[] { 0, 1 }, new int[] { 0, -1 }
    };

    /// <summary>
    /// Every distinct set of cells (as a BigInteger bitmask, so any board size works) on which word can be
    /// traced by a path of adjacent tiles, each used once.
    /// </summary>
    private static SortedSet<BigInteger> Placements(char[][] board, string word)
    {
        int n = board.Length;
        SortedSet<BigInteger> found = new SortedSet<BigInteger>();
        for (int r = 0; r < n; r++)
        {
            for (int c = 0; c < n; c++)
            {
                Extend(board, word, found, r, c, 0, BigInteger.Zero);
            }
        }
        return found;
    }

    private static void Extend(char[][] board, string word, SortedSet<BigInteger> found, int r, int c, int index,
        BigInteger maskIn)
    {
        if (board[r][c] != word[index])
        {
            return;
        }
        int n = board.Length;
        BigInteger mask = maskIn | (BigInteger.One << (r * n + c));   // setBit
        if (index == word.Length - 1)
        {
            found.Add(mask);
            return;
        }
        foreach (int[] d in DIRECTIONS)
        {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nr < n && nc >= 0 && nc < n && !TestBit(mask, nr * n + nc))
            {
                Extend(board, word, found, nr, nc, index + 1, mask);
            }
        }
    }

    private static bool TestBit(BigInteger mask, int bit)
    {
        return !(mask & (BigInteger.One << bit)).IsZero;
    }

    private sealed record State(int Index, BigInteger Taken);

    /// <summary>
    /// Two steps. First find, for every dictionary word, every distinct group of tiles it can occupy (a path of
    /// horizontally/vertically adjacent tiles, no tile twice), recorded as a bitmask over the n*n tiles. Second,
    /// pick the largest set of words with pairwise DISJOINT tiles: a set-packing search over the words, branching
    /// for each word on "skip it" or "place it on any placement that avoids the tiles already taken", memoised on
    /// (word index, taken tiles). Each dictionary word is used at most once (the prompt counts distinct words from
    /// the dictionary).
    ///
    /// board is a square grid of single characters (a non-square board throws ArgumentException); the dictionary
    /// is any collection of words. Empty words are ignored. Letters match exactly (case-sensitive).
    ///
    /// The packing is NP-hard in general, so the worst case is exponential; it is fast for the board sizes
    /// this puzzle is posed on.
    ///
    /// Time Complexity: exponential in the number of words in the worst case
    /// Space Complexity: O(states memoised)
    /// </summary>
    public static int MaxWordsPacked(char[][] board, IEnumerable<string> dictionary)
    {
        int n = board.Length;
        foreach (char[] row in board)
        {
            if (row.Length != n)
            {
                throw new ArgumentException("the board must be square");
            }
        }
        List<List<BigInteger>> wordsWithOptions = new List<List<BigInteger>>();
        foreach (string word in new SortedSet<string>(dictionary, StringComparer.Ordinal))
        {
            if (word.Length != 0)
            {
                SortedSet<BigInteger> options = Placements(board, word);
                if (options.Count != 0)
                {
                    wordsWithOptions.Add(new List<BigInteger>(options));
                }
            }
        }
        return Best(wordsWithOptions, new Dictionary<State, int>(), 0, BigInteger.Zero);
    }

    private static int Best(List<List<BigInteger>> wordsWithOptions, Dictionary<State, int> memo, int index,
        BigInteger taken)
    {
        if (index == wordsWithOptions.Count)
        {
            return 0;
        }
        State key = new State(index, taken);
        if (memo.TryGetValue(key, out int cached))
        {
            return cached;
        }
        int result = Best(wordsWithOptions, memo, index + 1, taken);
        foreach (BigInteger mask in wordsWithOptions[index])
        {
            if ((mask & taken).IsZero)
            {
                result = Math.Max(result, 1 + Best(wordsWithOptions, memo, index + 1, taken | mask));
            }
        }
        memo[key] = result;
        return result;
    }

    /// <summary>
    /// Independent oracle that works on the board itself rather than on precomputed placements: for each word in
    /// turn, either skip it or trace it on the CURRENT set of free tiles (marking tiles taken, backing out on
    /// failure) and continue with the remaining words.
    /// </summary>
    public static int MaxWordsByBoardSearch(char[][] board, IEnumerable<string> dictionary)
    {
        int n = board.Length;
        List<string> words = new List<string>();
        foreach (string word in new SortedSet<string>(dictionary, StringComparer.Ordinal))
        {
            if (word.Length != 0)
            {
                words.Add(word);
            }
        }
        BoardSearch search = new BoardSearch(board, n, words);
        search.Go(0, 0);
        return search.BestCount;
    }

    private sealed class BoardSearch
    {
        private readonly char[][] board;
        private readonly int n;
        private readonly List<string> words;
        private readonly bool[,] taken;
        public int BestCount = 0;

        public BoardSearch(char[][] board, int n, List<string> words)
        {
            this.board = board;
            this.n = n;
            this.words = words;
            this.taken = new bool[n, n];
        }

        public void Go(int i, int count)
        {
            BestCount = Math.Max(BestCount, count);
            if (i == words.Count)
            {
                return;
            }
            Go(i + 1, count);
            for (int r = 0; r < n; r++)
            {
                for (int c = 0; c < n; c++)
                {
                    PlaceWord(words[i], 0, r, c, () => Go(i + 1, count + 1));
                }
            }
        }

        private void PlaceWord(string word, int index, int r, int c, Action continuation)
        {
            if (board[r][c] != word[index] || taken[r, c])
            {
                return;
            }
            taken[r, c] = true;
            if (index == word.Length - 1)
            {
                continuation();
            }
            else
            {
                foreach (int[] d in DIRECTIONS)
                {
                    int nr = r + d[0];
                    int nc = c + d[1];
                    if (nr >= 0 && nr < n && nc >= 0 && nc < n)
                    {
                        PlaceWord(word, index + 1, nr, nc, continuation);
                    }
                }
            }
            taken[r, c] = false;
        }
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

    private static string Fmt(IEnumerable<string> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    // Java Arrays.deepToString(char[][]): [[a, b], [c, d]]
    private static string DeepToString(char[][] grid)
    {
        return "[" + string.Join(", ", grid.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    private static HashSet<string> Set(params string[] words)
    {
        return new HashSet<string>(words);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        char[][] board = new char[][]
        {
            new char[] { 'e', 'a', 'n' }, new char[] { 't', 't', 'i' }, new char[] { 'a', 'r', 'a' }
        };
        HashSet<string> dictionary = Set("eat", "rain", "in", "rat");
        int result = MaxWordsOnBoard.MaxWordsPacked(board, dictionary);
        Check(1, result == 3, "prompt example: eat, in and rat fit together; eat + rain only gives 2 | Expected: 3, "
            + "Got: " + result);

        Check(2, MaxWordsOnBoard.MaxWordsPacked(board, Set("eat", "rain")) == 2,
            "eat and rain do fit together (2 words), so the answer is 2 here");
        Check(3, MaxWordsOnBoard.MaxWordsPacked(board, Set("rain")) == 1 && MaxWordsOnBoard.MaxWordsPacked(board, Set("xyz")) == 0
            && MaxWordsOnBoard.MaxWordsPacked(board, Set()) == 0, "one word, an absent word, an empty dictionary");
        char[][] single = new char[][] { new char[] { 'a' } };
        Check(4, MaxWordsOnBoard.MaxWordsPacked(single, Set("a")) == 1 && MaxWordsOnBoard.MaxWordsPacked(single, Set("a", "aa")) == 1,
            "a 1 x 1 board");
        char[][] allA = new char[][] { new char[] { 'a', 'a' }, new char[] { 'a', 'a' } };
        Check(5, MaxWordsOnBoard.MaxWordsPacked(allA, Set("a", "aa", "aaa", "aaaa")) == 2,
            "a 2 x 2 board of a's has 4 tiles: 'a' + 'aaa' (or 'a' + 'aa') fit, but three words would need "
            + "1 + 2 + 3 = 6 tiles");

        bool raised = false;
        try
        {
            MaxWordsOnBoard.MaxWordsPacked(new char[][] { new char[] { 'a', 'b' } }, Set("a"));
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(6, raised, "a non-square board raises IllegalArgumentException");

        JavaRandom rng = new JavaRandom(148);
        List<string> bad = new List<string>();
        for (int round = 0; round < 150; round++)
        {
            int n = 1 + rng.NextInt(3);
            int alphabet = 1 + rng.NextInt(3);
            char[][] grid = new char[n][];
            for (int r = 0; r < n; r++)
            {
                grid[r] = new char[n];
                for (int c = 0; c < n; c++)
                {
                    grid[r][c] = (char)('a' + rng.NextInt(alphabet));
                }
            }
            SortedSet<string> words = new SortedSet<string>(StringComparer.Ordinal);
            int wordCount = rng.NextInt(6);
            for (int w = 0; w < wordCount; w++)
            {
                StringBuilder sb = new StringBuilder();
                int length = 1 + rng.NextInt(4);
                for (int i = 0; i < length; i++)
                {
                    sb.Append((char)('a' + rng.NextInt(alphabet)));
                }
                words.Add(sb.ToString());
            }
            if (MaxWordsOnBoard.MaxWordsPacked(grid, words) != MaxWordsOnBoard.MaxWordsByBoardSearch(grid, words))
            {
                bad.Add(DeepToString(grid) + " " + Fmt(words));
            }
        }
        Check(7, bad.Count == 0, "150 seeded random boards (up to 3 x 3) match the independent board-search oracle "
            + "| Bad: " + Fmt(bad.GetRange(0, Math.Min(1, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
