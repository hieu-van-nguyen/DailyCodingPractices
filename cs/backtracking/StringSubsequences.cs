/*
 * This problem was asked by Microsoft.
 *
 * Given a string, generate all possible subsequences of the string.
 *
 * For example, given the string xyz, return an array or set with the following strings:
 *
 * ```
 * x
 * y
 * z
 * xy
 * xz
 * yz
 * xyz
 * ```
 *
 * Note that zx is not a valid subsequence since it is not in the order of the given string.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_backtracking_StringSubsequences;

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
            r = (int)((bound * (long)r) >> 31);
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

public static class StringSubsequences
{
    /// <summary>
    /// A subsequence keeps some of the characters in their original order, so it is a choice of positions: for
    /// each length 1..n take every combination of that many positions (generated in increasing position order,
    /// which preserves the string's order). Results come out by length, then left to right, exactly as listed in
    /// the prompt for "xyz".
    ///
    /// The empty subsequence is left out, as in the prompt. When characters repeat ("aab") different position
    /// sets can spell the same text, so duplicates are dropped, keeping the first occurrence; the result is the
    /// list of DISTINCT non-empty subsequences. A string of n different characters has 2^n - 1 of them, so n
    /// beyond about 20 is impractical.
    ///
    /// Time Complexity: O(n * 2^n)
    /// Space Complexity: O(n * 2^n) for the result
    /// </summary>
    public static List<string> Subsequences(string s)
    {
        int n = s.Length;
        HashSet<string> seen = new HashSet<string>();
        List<string> ordered = new List<string>();
        for (int length = 1; length <= n; length++)
        {
            int[] positions = new int[length];
            for (int i = 0; i < length; i++)
            {
                positions[i] = i;
            }
            while (true)
            {
                StringBuilder text = new StringBuilder(length);
                foreach (int position in positions)
                {
                    text.Append(s[position]);
                }
                string candidate = text.ToString();
                if (seen.Add(candidate))
                {
                    ordered.Add(candidate);
                }

                // advance to the next combination of positions in lexicographic order
                int pivot = length - 1;
                while (pivot >= 0 && positions[pivot] == n - length + pivot)
                {
                    pivot--;
                }
                if (pivot < 0)
                {
                    break;
                }
                positions[pivot]++;
                for (int j = pivot + 1; j < length; j++)
                {
                    positions[j] = positions[j - 1] + 1;
                }
            }
        }
        return ordered;
    }

    /// <summary>
    /// Independent oracle: every bitmask over the positions selects one subsequence; collect the distinct
    /// non-empty ones as a set. Requires s.Length &lt;= 30.
    /// </summary>
    public static HashSet<string> SubsequencesByBitmask(string s)
    {
        if (s.Length > 30)
        {
            throw new ArgumentException("string too long for the bitmask oracle");
        }
        HashSet<string> result = new HashSet<string>();
        for (int mask = 1; mask < (1 << s.Length); mask++)
        {
            StringBuilder text = new StringBuilder();
            for (int i = 0; i < s.Length; i++)
            {
                if (((mask >> i) & 1) == 1)
                {
                    text.Append(s[i]);
                }
            }
            result.Add(text.ToString());
        }
        return result;
    }

    /// <summary>True if candidate's characters appear in s in the same order.</summary>
    public static bool IsSubsequence(string candidate, string s)
    {
        int next = 0;
        for (int i = 0; i < s.Length && next < candidate.Length; i++)
        {
            if (s[i] == candidate[next])
            {
                next++;
            }
        }
        return next == candidate.Length;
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string> result = StringSubsequences.Subsequences("xyz");
        Check(1, result.SequenceEqual(new List<string> { "x", "y", "z", "xy", "xz", "yz", "xyz" }),
            "prompt example in the prompt's order | Got: " + Fmt(result));

        Check(2, !result.Contains("zx") && !StringSubsequences.IsSubsequence("zx", "xyz")
                && StringSubsequences.IsSubsequence("xz", "xyz"),
            "zx is not a subsequence (order matters)");

        string[] texts = { "", "a", "ab", "aa", "aab" };
        List<List<string>> expected = new List<List<string>>
        {
            new List<string>(),
            new List<string> { "a" },
            new List<string> { "a", "b", "ab" },
            new List<string> { "a", "aa" },
            new List<string> { "a", "b", "aa", "ab", "aab" },
        };
        int number = 2;
        for (int i = 0; i < texts.Length; i++)
        {
            number++;
            List<string> got = StringSubsequences.Subsequences(texts[i]);
            Check(number, got.SequenceEqual(expected[i]),
                "'" + texts[i] + "' | Expected: " + Fmt(expected[i]) + ", Got: " + Fmt(got));
        }

        number++;
        List<int> sizes = new List<int>();
        bool sizesOk = true;
        for (int n = 0; n <= 10; n++)
        {
            int size = StringSubsequences.Subsequences("abcdefghij".Substring(0, n)).Count;
            sizes.Add(size);
            sizesOk &= size == (1 << n) - 1;
        }
        Check(number, sizesOk, "n distinct characters give 2^n - 1 subsequences (n = 0..10) | Got: " + Fmt(sizes));

        number++;
        JavaRandom rng = new JavaRandom(185);
        List<string> bad = new List<string>();
        for (int round = 0; round < 500; round++)
        {
            StringBuilder sb = new StringBuilder();
            int length = rng.NextInt(10);
            for (int i = 0; i < length; i++)
            {
                sb.Append("abc"[rng.NextInt(3)]);
            }
            string text = sb.ToString();
            List<string> subs = StringSubsequences.Subsequences(text);
            HashSet<string> subsSet = new HashSet<string>(subs);
            bool ok = subsSet.SetEquals(StringSubsequences.SubsequencesByBitmask(text))
                && subs.Count == subsSet.Count;
            foreach (string sub in subs)
            {
                ok &= StringSubsequences.IsSubsequence(sub, text);
            }
            if (!ok)
            {
                bad.Add(text);
            }
        }
        Check(number, bad.Count == 0, "500 seeded random strings (many repeated letters): the same set as the "
            + "bitmask method, no duplicates, and every item is a real subsequence | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        List<string> eight = StringSubsequences.Subsequences("abcdefgh");
        bool sorted = true;
        for (int i = 1; i < eight.Count; i++)
        {
            sorted &= eight[i - 1].Length <= eight[i].Length;
        }
        Check(number, sorted, "results are ordered by length");

        return failures > 0 ? 1 : 0;
    }
}
