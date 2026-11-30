/*
 * This problem was asked by Google.
 *
 * Given a string, return the length of the longest palindromic subsequence in the string.
 *
 * For example, given the following string:
 *
 * MAPTPTMTPA
 * Return 7, since the longest palindromic subsequence in the string is APTMTPA. Recall that a subsequence of a string does not have to be contiguous!
 *
 * Your algorithm should run in O(n^2) time and space.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_dynamic_programming_LongestPalindromicSubsequence;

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

public static class LongestPalindromicSubsequence
{
    /// <summary>Fills the interval table: best[i][j] is the longest palindromic subsequence length of s[i..j] (inclusive).</summary>
    private static int[][] BuildTable(string s)
    {
        int n = s.Length;
        int[][] best = new int[n][];
        for (int row = 0; row < n; row++)
        {
            best[row] = new int[n];
        }
        for (int i = n - 1; i >= 0; i--)
        {
            best[i][i] = 1;
            for (int j = i + 1; j < n; j++)
            {
                if (s[i] == s[j])
                {
                    best[i][j] = 2 + (i + 1 <= j - 1 ? best[i + 1][j - 1] : 0);
                }
                else
                {
                    best[i][j] = Math.Max(best[i + 1][j], best[i][j - 1]);
                }
            }
        }
        return best;
    }

    /// <summary>
    /// Interval DP. best[i][j] is the length of the longest palindromic subsequence of s[i..j] (inclusive):
    /// - i == j: 1 (a single character);
    /// - s[i] == s[j]: 2 + best[i+1][j-1] (both ends can wrap the best palindrome of the inside);
    /// - otherwise: max(best[i+1][j], best[i][j-1]) (drop one end).
    /// An empty inside counts as 0. Rows are filled from the bottom (i going down from n-1) so the cells needed
    /// are always ready; the answer is best[0][n-1]. An empty string gives 0. The string is compared by UTF-16
    /// code units.
    ///
    /// Time Complexity: O(n^2)
    /// Space Complexity: O(n^2)
    /// </summary>
    // Java's longestPalindromicSubsequence is renamed Compute (CS0542: member may not equal its type name).
    public static int Compute(string s)
    {
        int n = s.Length;
        if (n == 0)
        {
            return 0;
        }
        return BuildTable(s)[0][n - 1];
    }

    /// <summary>The same DP, then walk the table from the outer corner to recover one longest palindromic subsequence itself.</summary>
    public static string PalindromicSubsequence(string s)
    {
        int n = s.Length;
        if (n == 0)
        {
            return "";
        }
        int[][] best = BuildTable(s);
        StringBuilder left = new StringBuilder();
        StringBuilder right = new StringBuilder();
        int i = 0;
        int j = n - 1;
        while (i <= j)
        {
            if (i == j)
            {
                left.Append(s[i]);
                break;
            }
            if (s[i] == s[j])
            {
                left.Append(s[i]);
                right.Append(s[j]);
                i++;
                j--;
            }
            else if (best[i + 1][j] >= best[i][j - 1])
            {
                i++;
            }
            else
            {
                j--;
            }
        }
        return left.ToString() + ReverseText(right.ToString());
    }

    internal static string ReverseText(string text)
    {
        char[] chars = text.ToCharArray();
        Array.Reverse(chars);
        return new string(chars);
    }

    /// <summary>Independent oracle: a longest palindromic subsequence is a longest common subsequence of s and its reverse.</summary>
    public static int LongestPalindromicSubsequenceByLcs(string s)
    {
        string reverse = ReverseText(s);
        int[] previous = new int[s.Length + 1];
        for (int a = 0; a < s.Length; a++)
        {
            int[] current = new int[s.Length + 1];
            for (int j = 1; j <= reverse.Length; j++)
            {
                current[j] = s[a] == reverse[j - 1]
                        ? previous[j - 1] + 1
                        : Math.Max(previous[j], current[j - 1]);
            }
            previous = current;
        }
        return previous[s.Length];
    }

    /// <summary>Second oracle for short strings (at most 30 characters): test every subsequence.</summary>
    public static int LongestPalindromicSubsequenceByBruteForce(string s)
    {
        if (s.Length > 30)
        {
            throw new ArgumentException("brute force is only meant for short strings");
        }
        int best = 0;
        for (int mask = 0; mask < (1 << s.Length); mask++)
        {
            StringBuilder piece = new StringBuilder();
            for (int i = 0; i < s.Length; i++)
            {
                if (((mask >> i) & 1) == 1)
                {
                    piece.Append(s[i]);
                }
            }
            string pieceText = piece.ToString();
            if (IsPalindrome(pieceText))
            {
                best = Math.Max(best, pieceText.Length);
            }
        }
        return best;
    }

    internal static bool IsPalindrome(string text)
    {
        for (int i = 0, j = text.Length - 1; i < j; i++, j--)
        {
            if (text[i] != text[j])
            {
                return false;
            }
        }
        return true;
    }

    public static bool IsSubsequence(string candidate, string s)
    {
        int pos = 0;
        for (int i = 0; i < s.Length && pos < candidate.Length; i++)
        {
            if (s[i] == candidate[pos])
            {
                pos++;
            }
        }
        return pos == candidate.Length;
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

    private static string RandomString(JavaRandom rng, string alphabet, int length)
    {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++)
        {
            sb.Append(alphabet[rng.NextInt(alphabet.Length)]);
        }
        return sb.ToString();
    }

    private static string Fmt(List<string> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int result = LongestPalindromicSubsequence.Compute("MAPTPTMTPA");
        Check(1, result == 7, $"prompt example | Expected: 7, Got: {result}");

        string palindrome = LongestPalindromicSubsequence.PalindromicSubsequence("MAPTPTMTPA");
        Check(2, palindrome.Length == 7 && LongestPalindromicSubsequence.IsPalindrome(palindrome)
                && LongestPalindromicSubsequence.IsSubsequence(palindrome, "MAPTPTMTPA"),
                $"a 7-letter palindromic subsequence is recovered (the prompt shows APTMTPA) | Got: {palindrome}");

        string[] texts = { "", "a", "ab", "aa", "aba", "abcba", "abcd", "bbbab", "cbbd", "character", "agbdba", "aaaa" };
        int[] expecteds = { 0, 1, 1, 2, 3, 5, 1, 4, 2, 5, 5, 4 };
        int testNumber = 2;
        for (int i = 0; i < texts.Length; i++)
        {
            testNumber++;
            result = LongestPalindromicSubsequence.Compute(texts[i]);
            Check(testNumber,
                    result == expecteds[i] && expecteds[i] == LongestPalindromicSubsequence.LongestPalindromicSubsequenceByLcs(texts[i]),
                    $"\"{texts[i]}\" | Expected: {expecteds[i]}, Got: {result}");
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(196);
        List<string> bad = new List<string>();
        for (int round = 0; round < 1500; round++)
        {
            string roundText = RandomString(rng, "abcd", rng.NextInt(13));
            int length = LongestPalindromicSubsequence.Compute(roundText);
            string built = LongestPalindromicSubsequence.PalindromicSubsequence(roundText);
            if (length != LongestPalindromicSubsequence.LongestPalindromicSubsequenceByBruteForce(roundText)
                    || length != LongestPalindromicSubsequence.LongestPalindromicSubsequenceByLcs(roundText)
                    || built.Length != length || !LongestPalindromicSubsequence.IsPalindrome(built)
                    || !LongestPalindromicSubsequence.IsSubsequence(built, roundText))
            {
                bad.Add(roundText);
            }
        }
        string badText = Fmt(bad.Take(3).ToList());
        Check(testNumber, bad.Count == 0, "1500 seeded random strings: the length equals brute force and the "
                + "LCS-with-reverse method, and the recovered string is a real palindromic subsequence of that length | Bad: "
                + badText);

        testNumber++;
        string bigText = RandomString(rng, "abc", 1500);
        Check(testNumber,
                LongestPalindromicSubsequence.Compute(bigText) == LongestPalindromicSubsequence.LongestPalindromicSubsequenceByLcs(bigText),
                "a 1500-character string (2.25 million table cells) agrees with the LCS method");

        return failures > 0 ? 1 : 0;
    }
}
