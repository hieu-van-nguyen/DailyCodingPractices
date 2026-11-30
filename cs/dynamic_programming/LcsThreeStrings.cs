/*
 * This problem was asked by YouTube.
 *
 * Write a program that computes the length of the longest common
 * subsequence of three given strings. For example, given "epidemiologist",
 * "refrigeration", and "supercalifragilisticexpialodocious", it should
 * return 5, since the longest common subsequence is "eieio"
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;
using System.Text;

namespace Dcp_dynamic_programming_LcsThreeStrings;

public static class LcsThreeStrings
{
    /// <summary>
    /// The two-string LCS recurrence with one more dimension. Let L[i][j][k] be the LCS length of the prefixes
    /// a[:i], b[:j], c[:k]:
    ///
    /// if a[i-1] == b[j-1] == c[k-1]:  L[i][j][k] = L[i-1][j-1][k-1] + 1
    /// else: the best of dropping the last character of one string:
    ///       max(L[i-1][j][k], L[i][j-1][k], L[i][j][k-1])
    ///
    /// Row i only needs row i - 1, so just two (len(b)+1) x (len(c)+1) layers are kept.
    ///
    /// Time Complexity: O(n * m * p)
    /// Space Complexity: O(m * p)
    /// </summary>
    public static int Lcs3Length(string a, string b, string c)
    {
        int m = b.Length;
        int p = c.Length;
        int[][] previous = NewLayer(m, p);
        for (int i = 1; i <= a.Length; i++)
        {
            int[][] current = NewLayer(m, p);
            for (int j = 1; j <= m; j++)
            {
                for (int k = 1; k <= p; k++)
                {
                    if (a[i - 1] == b[j - 1] && b[j - 1] == c[k - 1])
                    {
                        current[j][k] = previous[j - 1][k - 1] + 1;
                    }
                    else
                    {
                        current[j][k] = Math.Max(previous[j][k], Math.Max(current[j - 1][k], current[j][k - 1]));
                    }
                }
            }
            previous = current;
        }
        return previous[m][p];
    }

    private static int[][] NewLayer(int rows, int cols)
    {
        int[][] layer = new int[rows + 1][];
        for (int r = 0; r <= rows; r++)
        {
            layer[r] = new int[cols + 1];
        }
        return layer;
    }

    /// <summary>
    /// Independent oracle: longest subsequence of the shortest string that is also one of the others (every
    /// subset of the shortest string's positions is tried, so the shortest string may have at most 30
    /// characters).
    /// </summary>
    public static int Lcs3BruteForce(string a, string b, string c)
    {
        string[] sorted = new string[] { a, b, c }.OrderBy(text => text.Length).ToArray();
        string shortest = sorted[0];
        if (shortest.Length > 30)
        {
            throw new ArgumentException("the brute-force oracle supports at most 30 characters");
        }
        int best = 0;
        for (int mask = 1; mask < (1 << shortest.Length); mask++)
        {
            int length = BitOperations.PopCount((uint)mask);
            if (length <= best)
            {
                continue;
            }
            StringBuilder candidate = new StringBuilder();
            for (int i = 0; i < shortest.Length; i++)
            {
                if ((mask >> i & 1) == 1)
                {
                    candidate.Append(shortest[i]);
                }
            }
            string candidateText = candidate.ToString();
            if (IsSubsequence(candidateText, sorted[1]) && IsSubsequence(candidateText, sorted[2]))
            {
                best = length;
            }
        }
        return best;
    }

    private static bool IsSubsequence(string small, string big)
    {
        int at = 0;
        for (int i = 0; i < big.Length && at < small.Length; i++)
        {
            if (big[i] == small[at])
            {
                at++;
            }
        }
        return at == small.Length;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG), limited to what the tests use.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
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

        int result = LcsThreeStrings.Lcs3Length("epidemiologist", "refrigeration", "supercalifragilisticexpialodocious");
        Check(1, result == 5, "prompt example (eieio) | Expected: 5, Got: " + result);

        string[][] triples =
        {
            new string[] { "abc", "abc", "abc" },
            new string[] { "abc", "def", "ghi" },
            new string[] { "", "abc", "abc" },
            new string[] { "abcd", "acbd", "abdc" },               // "abd" is in all three
            new string[] { "aaaa", "aa", "aaa" },
            new string[] { "xyz", "xyz", "" },
            new string[] { "axbycz", "abc", "aabbcc" },
        };
        int[] expected = { 3, 0, 0, 3, 2, 0, 3 };
        int number = 1;
        for (int i = 0; i < triples.Length; i++)
        {
            number++;
            result = LcsThreeStrings.Lcs3Length(triples[i][0], triples[i][1], triples[i][2]);
            Check(number, result == expected[i], "'" + triples[i][0] + "', '" + triples[i][1] + "', '" + triples[i][2]
                + "' | Expected: " + expected[i] + ", Got: " + result);
        }

        number++;
        bool ok = LcsThreeStrings.Lcs3Length("abcde", "bdxe", "xbde") == 3 && LcsThreeStrings.Lcs3Length("xbde", "abcde", "bdxe") == 3
            && LcsThreeStrings.Lcs3Length("bdxe", "xbde", "abcde") == 3;
        Check(number, ok, "argument order does not matter (bde) | Expected: 3");

        number++;
        JavaRandom rng = new JavaRandom(35);
        List<string> bad = new List<string>();
        for (int round = 0; round < 300; round++)
        {
            string[] strings = new string[3];
            for (int s = 0; s < 3; s++)
            {
                StringBuilder sb = new StringBuilder();
                int length = rng.NextInt(8);
                for (int i = 0; i < length; i++)
                {
                    sb.Append("abc"[rng.NextInt(3)]);
                }
                strings[s] = sb.ToString();
            }
            if (LcsThreeStrings.Lcs3Length(strings[0], strings[1], strings[2]) != LcsThreeStrings.Lcs3BruteForce(strings[0], strings[1], strings[2]))
            {
                bad.Add(string.Join("/", strings));
            }
        }
        Check(number, bad.Count == 0, "300 seeded random triples match the subsequence-enumeration oracle | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(2, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
