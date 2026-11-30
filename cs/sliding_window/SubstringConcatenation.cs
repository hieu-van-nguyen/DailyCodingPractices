/*
 * This problem was asked by Dropbox.
 *
 * Given a string s and a list of words words, where each word is the same
 * length, find all starting indices of substrings in s that is a
 * concatenation of every word in words exactly once.
 *
 * For example, given s = "dogcatcatcodecatdog" and words = ["cat", "dog"],
 * return [0, 13], since "dogcat" starts at index 0 and "catdog" starts at
 * index 13.
 *
 * Given s = "barfoobazbitbyte" and words = ["dog", "cat"], return [] since
 * there are no substrings composed of "dog" and "cat" in s.
 *
 * The order of the indices does not matter.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_sliding_window_SubstringConcatenation;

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

    public bool NextBoolean()
    {
        return Next(1) != 0;
    }
}

public static class SubstringConcatenation
{
    private static Dictionary<string, int> CountWords(List<string> words)
    {
        Dictionary<string, int> counts = new Dictionary<string, int>();
        foreach (string word in words)
        {
            Merge(counts, word, 1);
        }
        return counts;
    }

    // Java's Map.merge(key, delta, Integer::sum): returns the new value (a missing key counts as 0).
    private static int Merge(Dictionary<string, int> counts, string key, int delta)
    {
        counts.TryGetValue(key, out int current);
        int updated = current + delta;
        counts[key] = updated;
        return updated;
    }

    // Java's Map.equals for the two count maps.
    private static bool SameCounts(Dictionary<string, int> a, Dictionary<string, int> b)
    {
        if (a.Count != b.Count)
        {
            return false;
        }
        foreach (KeyValuePair<string, int> entry in a)
        {
            if (!b.TryGetValue(entry.Key, out int other) || other != entry.Value)
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>
    /// Let L be the common word length and m the number of words. A match is a window of length L * m that splits
    /// into m consecutive L-sized chunks whose multiset equals <c>words</c>. Any start index falls into one of L
    /// residue classes mod L, so slide a word-sized window separately within each class: add the word entering on
    /// the right, and whenever a word is over-represented drop words from the left until it is fine again. When
    /// the window holds exactly m valid words, record the start. Repeated words in <c>words</c> are handled by
    /// counting multiplicities, and a word must be used exactly as many times as it appears.
    ///
    /// Returns the matching start indices in increasing order. An empty <c>words</c> list (or an empty
    /// string) returns an empty list.
    ///
    /// Time Complexity: O(n * L) (each of the L offsets scans n / L words in O(L) each)
    /// Space Complexity: O(m)
    /// </summary>
    public static List<int> FindConcatenations(string s, List<string> words)
    {
        List<int> results = new List<int>();
        if (words.Count == 0 || s.Length == 0)
        {
            return results;
        }

        int wordLen = words[0].Length;
        int totalWords = words.Count;
        Dictionary<string, int> need = CountWords(words);

        for (int offset = 0; offset < wordLen; offset++)
        {
            int left = offset;
            Dictionary<string, int> window = new Dictionary<string, int>();
            int matched = 0;
            for (int right = offset; right < s.Length - wordLen + 1; right += wordLen)
            {
                string word = s.Substring(right, wordLen);
                if (need.ContainsKey(word))
                {
                    Merge(window, word, 1);
                    matched++;
                    while (window[word] > need[word])
                    {
                        string dropped = s.Substring(left, wordLen);
                        Merge(window, dropped, -1);
                        matched--;
                        left += wordLen;
                    }
                    if (matched == totalWords)
                    {
                        results.Add(left);
                        string droppedFirst = s.Substring(left, wordLen);
                        Merge(window, droppedFirst, -1);
                        matched--;
                        left += wordLen;
                    }
                }
                else
                {
                    window.Clear();
                    matched = 0;
                    left = right + wordLen;
                }
            }
        }

        results.Sort();
        return results;
    }

    /// <summary>Independent oracle: test every start by chunking and comparing multisets.</summary>
    public static List<int> FindConcatenationsBruteForce(string s, List<string> words)
    {
        List<int> results = new List<int>();
        if (words.Count == 0 || s.Length == 0)
        {
            return results;
        }
        int wordLen = words[0].Length;
        int total = words.Count;
        Dictionary<string, int> need = CountWords(words);
        for (int i = 0; i <= s.Length - wordLen * total; i++)
        {
            List<string> chunks = new List<string>();
            for (int k = 0; k < total; k++)
            {
                chunks.Add(s.Substring(i + k * wordLen, wordLen));
            }
            if (SameCounts(CountWords(chunks), need))
            {
                results.Add(i);
            }
        }
        return results;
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

    private static string FmtList<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        (string S, List<string> Words, List<int> Expected)[] cases =
        {
            ("dogcatcatcodecatdog", new List<string> { "cat", "dog" }, new List<int> { 0, 13 }),
            ("barfoobazbitbyte", new List<string> { "dog", "cat" }, new List<int>()),
            ("barfoothefoobarman", new List<string> { "foo", "bar" }, new List<int> { 0, 9 }),
            ("wordgoodgoodgoodbestword", new List<string> { "word", "good", "best", "word" }, new List<int>()),
            ("wordgoodgoodgoodbestword", new List<string> { "word", "good", "best", "good" }, new List<int> { 8 }),
            ("aaaa", new List<string> { "aa", "aa" }, new List<int> { 0 }),                    // non-overlapping chunks only
            ("aaa", new List<string> { "a", "a" }, new List<int> { 0, 1 }),                    // overlapping windows both count
            ("", new List<string> { "a" }, new List<int>()),
            ("abc", new List<string>(), new List<int>()),
            ("lingmindraboofooowingdingbarrwingmonkeypoundcake", new List<string> { "fooo", "barr", "wing", "ding", "wing" },
                new List<int> { 13 }),
            ("catcat", new List<string> { "cat", "dog" }, new List<int>()),                 // each word must be used exactly once
        };
        int number = 0;
        foreach (var c in cases)
        {
            number++;
            string s = c.S;
            List<string> words = c.Words;
            List<int> expected = c.Expected;
            List<int> result = SubstringConcatenation.FindConcatenations(s, words);
            Check(number, result.SequenceEqual(expected), "s=\"" + s + "\", words=" + FmtList(words) + " | Expected: " + FmtList(expected)
                    + ", Got: " + FmtList(result));
        }

        number++;
        JavaRandom rng = new JavaRandom(4);
        List<string> mismatches = new List<string>();
        for (int round = 0; round < 400; round++)
        {
            StringBuilder sb = new StringBuilder();
            int length = rng.NextInt(15);
            for (int i = 0; i < length; i++)
            {
                sb.Append(rng.NextBoolean() ? 'a' : 'b');
            }
            string s = sb.ToString();
            int wordLen = 1 + rng.NextInt(2);
            List<string> words = new List<string>();
            int count = 1 + rng.NextInt(3);
            for (int w = 0; w < count; w++)
            {
                StringBuilder word = new StringBuilder();
                for (int i = 0; i < wordLen; i++)
                {
                    word.Append(rng.NextBoolean() ? 'a' : 'b');
                }
                words.Add(word.ToString());
            }
            if (!SubstringConcatenation.FindConcatenations(s, words).SequenceEqual(SubstringConcatenation.FindConcatenationsBruteForce(s, words)))
            {
                mismatches.Add(s + " " + FmtList(words));
            }
        }
        Check(number, mismatches.Count == 0, "400 seeded random cases (repeated words included) match the oracle | "
                + "Mismatches: " + FmtList(mismatches.GetRange(0, Math.Min(2, mismatches.Count))));

        return failures > 0 ? 1 : 0;
    }
}
