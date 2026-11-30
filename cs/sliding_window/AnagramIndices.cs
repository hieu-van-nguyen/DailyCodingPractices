/*
 * This problem was asked by Google.
 *
 * Given a word W and a string S, find all starting indices in S which are
 * anagrams of W.
 *
 * For example, given that W is "ab", and S is "abxaba", return 0, 3, and 4.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_sliding_window_AnagramIndices;

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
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
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            int u = r;
            while (true)
            {
                r = u % bound;
                if (unchecked(u - r + m) >= 0)
                {
                    break;
                }
                u = Next(31);
            }
        }
        return r;
    }
}

public static class AnagramIndices
{
    /// <summary>Java's Map.equals for two count tables: same size and every entry of one present in the other.</summary>
    private static bool SameCounts(Dictionary<char, int> first, Dictionary<char, int> second)
    {
        if (first.Count != second.Count)
        {
            return false;
        }
        foreach (KeyValuePair<char, int> entry in first)
        {
            if (!second.TryGetValue(entry.Key, out int other) || other != entry.Value)
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>
    /// Fixed-size sliding window of length len(W) over S. Keep a character count for the window and update it
    /// incrementally (add the entering character, drop the leaving one) instead of recounting from scratch; the
    /// window is an anagram whenever its counts equal W's. Zero counts are removed so map equality compares only
    /// real entries. Characters are UTF-16 chars.
    ///
    /// An empty W has no meaningful anagram positions, so it returns an empty list.
    ///
    /// Time Complexity: O(n * k) in the worst case where k is the number of distinct characters (each step
    /// compares two small count tables)
    /// Space Complexity: O(k)
    /// </summary>
    public static List<int> FindAnagramIndices(string w, string s)
    {
        int size = w.Length;
        List<int> indices = new List<int>();
        if (size == 0 || size > s.Length)
        {
            return indices;
        }

        Dictionary<char, int> need = new Dictionary<char, int>();
        for (int i = 0; i < size; i++)
        {
            need[w[i]] = need.GetValueOrDefault(w[i], 0) + 1;
        }
        Dictionary<char, int> window = new Dictionary<char, int>();
        for (int i = 0; i < size; i++)
        {
            window[s[i]] = window.GetValueOrDefault(s[i], 0) + 1;
        }

        for (int start = 0; start <= s.Length - size; start++)
        {
            if (start > 0)
            {
                char leaving = s[start - 1];
                int remaining = window.GetValueOrDefault(leaving, 0) - 1;
                if (remaining == 0)
                {
                    window.Remove(leaving);
                }
                else
                {
                    window[leaving] = remaining;
                }
                char entering = s[start + size - 1];
                window[entering] = window.GetValueOrDefault(entering, 0) + 1;
            }
            if (SameCounts(window, need))
            {
                indices.Add(start);
            }
        }
        return indices;
    }

    /// <summary>Independent oracle: sort every window and compare it with the sorted word.</summary>
    public static List<int> FindAnagramIndicesBySorting(string w, string s)
    {
        List<int> indices = new List<int>();
        int size = w.Length;
        if (size == 0 || size > s.Length)
        {
            return indices;
        }
        char[] sortedW = w.ToCharArray();
        Array.Sort(sortedW);
        for (int start = 0; start + size <= s.Length; start++)
        {
            char[] window = s.Substring(start, size).ToCharArray();
            Array.Sort(window);
            if (Enumerable.SequenceEqual(window, sortedW))
            {
                indices.Add(start);
            }
        }
        return indices;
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

    /// <summary>Java's List.toString(): [a, b, c].</summary>
    private static string Fmt(List<int> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static bool SameList(List<int> left, List<int> right)
    {
        if (left.Count != right.Count)
        {
            return false;
        }
        for (int i = 0; i < left.Count; i++)
        {
            if (left[i] != right[i])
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

        string[] ws = { "ab", "aa", "abc", "", "a", "abc", "ab" };
        string[] ss = { "abxaba", "aaaa", "ab", "abc", "", "cbaebabacd", "abab" };
        List<List<int>> expecteds = new List<List<int>>
        {
            new List<int> { 0, 3, 4 },
            new List<int> { 0, 1, 2 },           // overlapping matches
            new List<int>(),                     // W longer than S
            new List<int>(),
            new List<int>(),
            new List<int> { 0, 6 },
            new List<int> { 0, 1, 2 },
        };

        int number = 0;
        for (int i = 0; i < ws.Length; i++)
        {
            number++;
            List<int> result = AnagramIndices.FindAnagramIndices(ws[i], ss[i]);
            Check(number, SameList(result, expecteds[i]),
                "W=\"" + ws[i] + "\", S=\"" + ss[i] + "\" | Expected: " + Fmt(expecteds[i]) + ", Got: " + Fmt(result));
        }

        // Extra (Java): seeded random strings match the sort-every-window oracle.
        number++;
        JavaRandom rng = new JavaRandom(33);
        int bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            StringBuilder w = new StringBuilder();
            StringBuilder s = new StringBuilder();
            int wl = rng.NextInt(5);
            int sl = rng.NextInt(16);
            for (int i = 0; i < wl; i++)
            {
                w.Append((char)('a' + rng.NextInt(3)));
            }
            for (int i = 0; i < sl; i++)
            {
                s.Append((char)('a' + rng.NextInt(3)));
            }
            if (!SameList(AnagramIndices.FindAnagramIndices(w.ToString(), s.ToString()),
                    AnagramIndices.FindAnagramIndicesBySorting(w.ToString(), s.ToString())))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "1000 seeded random strings match sorting every window | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
