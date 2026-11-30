/*
 * This problem was asked by Square.
 *
 * Given a string and a set of characters, return the shortest substring
 * containing all the characters in the set.
 *
 * For example, given the string "figehaeci" and the set of characters
 * {a, e, i}, you should return "aeci".
 *
 * If there is no substring containing all the characters in the set,
 * return null.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_sliding_window_ShortestSubstringWithChars;

internal sealed class JavaRandom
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

public static class ShortestSubstringWithChars
{
    /// <summary>
    /// Variable-size sliding window. Expand <c>right</c> one character at a time, tracking how many times each
    /// needed character appears in the window and how many <em>distinct</em> needed characters are currently
    /// covered (<c>formed</c>). Whenever every needed character is covered, record the window if it's the
    /// shortest so far, then shrink from <c>left</c> until coverage breaks, and keep expanding.
    ///
    /// An empty character set is trivially satisfied by the empty string. Ties for shortest return the
    /// leftmost window. Returns <c>null</c> when no substring contains every character of the set.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(k), where k is the size of the character set
    /// </summary>
    public static string? ShortestSubstring(string s, ISet<char> chars)
    {
        HashSet<char> need = new HashSet<char>(chars);
        if (need.Count == 0)
        {
            return "";
        }

        Dictionary<char, int> counts = new Dictionary<char, int>();
        int formed = 0;
        int bestStart = -1;
        int bestEnd = -1;
        int left = 0;

        for (int right = 0; right < s.Length; right++)
        {
            char ch = s[right];
            if (need.Contains(ch))
            {
                counts.TryGetValue(ch, out int chCount);
                chCount++;
                counts[ch] = chCount;
                if (chCount == 1)
                {
                    formed++;
                }
            }

            while (formed == need.Count)
            {
                if (bestStart < 0 || right - left + 1 < bestEnd - bestStart)
                {
                    bestStart = left;
                    bestEnd = right + 1;
                }
                char leftCh = s[left];
                if (need.Contains(leftCh))
                {
                    counts.TryGetValue(leftCh, out int leftCount);
                    leftCount--;
                    counts[leftCh] = leftCount;
                    if (leftCount == 0)
                    {
                        formed--;
                    }
                }
                left++;
            }
        }

        return bestStart < 0 ? null : s.Substring(bestStart, bestEnd - bestStart);
    }

    /// <summary>Independent oracle: check every substring, shortest first, leftmost first.</summary>
    public static string? ShortestSubstringBruteForce(string s, ISet<char> chars)
    {
        if (chars.Count == 0)
        {
            return "";
        }
        for (int length = 1; length <= s.Length; length++)
        {
            for (int start = 0; start + length <= s.Length; start++)
            {
                string candidate = s.Substring(start, length);
                bool all = true;
                foreach (char c in chars)
                {
                    if (candidate.IndexOf(c) < 0)
                    {
                        all = false;
                        break;
                    }
                }
                if (all)
                {
                    return candidate;
                }
            }
        }
        return null;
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

    // Java prints new TreeSet<>(set): sorted, "[a, e, i]".
    private static string SortedText(HashSet<char> set)
    {
        return "[" + string.Join(", ", set.OrderBy(c => c)) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] strings = { "figehaeci", "abc", "a", "aab", "", "abc", "ADOBECODEBANC" };
        List<HashSet<char>> sets = new List<HashSet<char>>
        {
            new HashSet<char> { 'a', 'e', 'i' },
            new HashSet<char> { 'z' },
            new HashSet<char> { 'a' },
            new HashSet<char> { 'a', 'b' },
            new HashSet<char> { 'a' },
            new HashSet<char>(),
            new HashSet<char> { 'A', 'B', 'C' },
        };
        string?[] expecteds = { "aeci", null, "a", "ab", null, "", "BANC" };   // "aab" shrinks past the duplicate 'a'

        int number = 0;
        for (int i = 0; i < strings.Length; i++)
        {
            number++;
            string? result = ShortestSubstringWithChars.ShortestSubstring(strings[i], sets[i]);
            bool ok = expecteds[i] == null ? result == null : expecteds[i] == result;
            Check(number, ok, "s=\"" + strings[i] + "\", chars=" + SortedText(sets[i]) + " | Expected: " + (expecteds[i] ?? "null")
                    + ", Got: " + (result ?? "null"));
        }

        // Extra (Java): seeded random strings match the exhaustive oracle.
        number++;
        JavaRandom rng = new JavaRandom(61);
        int bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            StringBuilder sb = new StringBuilder();
            int length = rng.NextInt(16);
            for (int i = 0; i < length; i++)
            {
                sb.Append((char)('a' + rng.NextInt(5)));
            }
            HashSet<char> chars = new HashSet<char>();
            int count = rng.NextInt(4);
            for (int i = 0; i < count; i++)
            {
                chars.Add((char)('a' + rng.NextInt(5)));
            }
            string s = sb.ToString();
            string? got = ShortestSubstringWithChars.ShortestSubstring(s, chars);
            string? want = ShortestSubstringWithChars.ShortestSubstringBruteForce(s, chars);
            if (got == null ? want != null : got != want)
            {
                bad++;
            }
        }
        Check(number, bad == 0, "1000 seeded random strings match the exhaustive oracle | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
