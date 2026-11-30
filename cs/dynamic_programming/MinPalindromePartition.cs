/*
 * This problem was asked by Google.
 *
 * Given a string, split it into as few strings as possible such that each
 * string is a palindrome.
 *
 * For example, given the input string racecarannakayak, return
 * ["racecar", "anna", "kayak"].
 *
 * Given the input string abc, return ["a", "b", "c"]
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_dynamic_programming_MinPalindromePartition;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 11L) & Mask;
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
            r = unchecked((int)((bound * (long)r) >> 31));
        }
        else
        {
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }
}

public static class MinPalindromePartition
{
    /// <summary>
    /// Two-stage DP.
    /// 1. isPal[j][i] says whether s[j..i) is a palindrome, filled from the inside out: s[j..i) is one when its
    ///    end characters match and its interior s[j+1..i-1) is one (or has length &lt;= 1).
    /// 2. best[i] = fewest pieces for the prefix s[0..i), taken over every split point j with s[j..i) a
    ///    palindrome: best[i] = best[j] + 1. previous[i] remembers the chosen j so the pieces can be rebuilt
    ///    by walking back from the end.
    /// Ties are broken toward the earliest split point j (a longer last piece), so the result is deterministic;
    /// the number of pieces is always minimal. An empty string gives an empty list.
    ///
    /// Time Complexity: O(n^2)
    /// Space Complexity: O(n^2) for the palindrome table
    /// </summary>
    // Java's minPalindromePartition is renamed Compute (CS0542: member may not equal its type name).
    public static List<string> Compute(string s)
    {
        int n = s.Length;
        if (n == 0)
        {
            return new List<string>();
        }

        bool[,] isPal = new bool[n + 1, n + 1];
        for (int idx = 0; idx <= n; idx++)
        {
            isPal[idx, idx] = true;                       // empty slice
        }
        for (int length = 1; length <= n; length++)
        {
            for (int j = 0; j + length <= n; j++)
            {
                int end = j + length;
                if (length == 1)
                {
                    isPal[j, end] = true;
                }
                else
                {
                    isPal[j, end] = s[j] == s[end - 1] && isPal[j + 1, end - 1];
                }
            }
        }

        int[] best = new int[n + 1];                  // n + 1 = "not reached yet" (n pieces is a real answer, e.g. "abc")
        Array.Fill(best, n + 1);
        best[0] = 0;
        int[] previous = new int[n + 1];
        for (int i = 1; i <= n; i++)
        {
            for (int j = 0; j < i; j++)
            {
                if (isPal[j, i] && best[j] + 1 < best[i])
                {
                    best[i] = best[j] + 1;
                    previous[i] = j;
                }
            }
        }

        List<string> pieces = new List<string>();
        int cursor = n;
        while (cursor > 0)
        {
            pieces.Add(s.Substring(previous[cursor], cursor - previous[cursor]));
            cursor = previous[cursor];
        }
        pieces.Reverse();
        return pieces;
    }

    /// <summary>Independent oracle: exhaustively try every first palindrome piece.</summary>
    public static int MinPiecesBruteForce(string s)
    {
        if (s.Length == 0)
        {
            return 0;
        }
        int best = int.MaxValue;
        for (int k = 1; k <= s.Length; k++)
        {
            if (IsPalindrome(s.Substring(0, k)))
            {
                best = Math.Min(best, 1 + MinPiecesBruteForce(s.Substring(k)));
            }
        }
        return best;
    }

    internal static bool IsPalindrome(string text)
    {
        char[] chars = text.ToCharArray();
        Array.Reverse(chars);
        return new string(chars) == text;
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

    private static string Fmt(IEnumerable<string> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static bool Valid(string s, List<string> pieces)
    {
        if (string.Join("", pieces) != s)
        {
            return false;
        }
        foreach (string piece in pieces)
        {
            if (piece.Length == 0 || !MinPalindromePartition.IsPalindrome(piece))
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

        List<string> result = MinPalindromePartition.Compute("racecarannakayak");
        Check(1, result.SequenceEqual(new[] { "racecar", "anna", "kayak" }),
                $"prompt example | Expected: [racecar, anna, kayak], Got: {Fmt(result)}");

        result = MinPalindromePartition.Compute("abc");
        Check(2, result.SequenceEqual(new[] { "a", "b", "c" }), $"no palindromes longer than 1 | Expected: [a, b, c], Got: {Fmt(result)}");

        Check(3, MinPalindromePartition.Compute("").Count == 0, "empty string");
        Check(4, MinPalindromePartition.Compute("a").SequenceEqual(new[] { "a" }), "single character");

        result = MinPalindromePartition.Compute("level");
        Check(5, result.SequenceEqual(new[] { "level" }), $"whole string is a palindrome | Got: {Fmt(result)}");

        result = MinPalindromePartition.Compute("aab");
        Check(6, result.SequenceEqual(new[] { "aa", "b" }), $"Expected: [aa, b], Got: {Fmt(result)}");

        string s = "abacdc";                // "aba" + "cdc" = 2
        result = MinPalindromePartition.Compute(s);
        Check(7, Valid(s, result) && result.Count == 2, $"two palindromes | Got: {Fmt(result)}");

        s = "abbaabc";                      // minimality is verified by the oracle
        result = MinPalindromePartition.Compute(s);
        bool ok = Valid(s, result) && result.Count == MinPalindromePartition.MinPiecesBruteForce(s);
        Check(8, ok, $"\"{s}\" is minimal and valid | Got: {Fmt(result)}");

        JavaRandom rng = new JavaRandom(8);
        string alphabet = "abc";
        List<string> bad = new List<string>();
        for (int round = 0; round < 500; round++)
        {
            StringBuilder sb = new StringBuilder();
            for (int i = rng.NextInt(12); i > 0; i--)
            {
                sb.Append(alphabet[rng.NextInt(alphabet.Length)]);
            }
            s = sb.ToString();
            List<string> pieces = MinPalindromePartition.Compute(s);
            if (!Valid(s, pieces) || pieces.Count != MinPalindromePartition.MinPiecesBruteForce(s))
            {
                bad.Add(s + " -> " + Fmt(pieces));
            }
        }
        Check(9, bad.Count == 0, "500 seeded random strings: valid pieces and minimal count match the oracle | Bad: "
                + Fmt(bad.Take(2)));

        return failures > 0 ? 1 : 0;
    }
}
