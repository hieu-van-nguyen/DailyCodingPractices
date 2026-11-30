/*
 * This problem was asked by Robinhood.
 *
 * Given an array of strings, group anagrams together.
 *
 * For example, given the following array:
 *
 * ["eat", "ate", "apt", "pat", "tea", "now"]
 *
 * Return:
 *
 * [["eat", "ate", "tea"],
 *  ["apt", "pat"],
 *  ["now"]]
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_hashing_GroupAnagrams;

public static class GroupAnagrams
{
    /// <summary>Like Java's String.codePoints(): UTF-16 pairs are combined, lone surrogates stay as themselves.</summary>
    private static int[] CodePoints(string word)
    {
        List<int> result = new List<int>();
        for (int i = 0; i < word.Length; i++)
        {
            char c = word[i];
            if (char.IsHighSurrogate(c) && i + 1 < word.Length && char.IsLowSurrogate(word[i + 1]))
            {
                result.Add(char.ConvertToUtf32(c, word[i + 1]));
                i++;
            }
            else
            {
                result.Add(c);
            }
        }
        return result.ToArray();
    }

    private static void AppendCodePoint(StringBuilder sb, int codePoint)
    {
        if (codePoint >= 0x10000)
        {
            sb.Append(char.ConvertFromUtf32(codePoint));
        }
        else
        {
            sb.Append((char)codePoint);
        }
    }

    /// <summary>
    /// Two words are anagrams exactly when they have the same letters in some order, i.e. the same sorted
    /// letters. Use the sorted letters as a map key and collect words under it. An insertion-ordered grouping keeps
    /// insertion order, so groups appear in the order their first word appeared and words inside a group keep input
    /// order: for the prompt's list this reproduces its answer exactly. Repeated words are kept (each occurrence is
    /// listed). Matching is case sensitive. Letters are Unicode code points.
    ///
    /// (Java method groupAnagrams is named Compute here: a member may not share its class's name.)
    ///
    /// Time Complexity: O(n * k log k) for n words of length up to k
    /// Space Complexity: O(n * k)
    /// </summary>
    public static List<List<string>> Compute(List<string> words)
    {
        Dictionary<string, int> positions = new Dictionary<string, int>(StringComparer.Ordinal);
        List<List<string>> groups = new List<List<string>>();
        foreach (string word in words)
        {
            StringBuilder key = new StringBuilder();
            int[] sortedPoints = CodePoints(word);
            Array.Sort(sortedPoints);
            foreach (int codePoint in sortedPoints)
            {
                AppendCodePoint(key, codePoint);
            }
            string keyText = key.ToString();
            if (!positions.TryGetValue(keyText, out int position))
            {
                position = groups.Count;
                positions[keyText] = position;
                groups.Add(new List<string>());
            }
            groups[position].Add(word);
        }
        return groups;
    }

    /// <summary>
    /// Same grouping with an O(k) key per word instead of sorting: a map of letter counts (for any characters, a
    /// sorted map of code point to count, here rendered as a canonical "codepoint:count," text so that equal maps
    /// give equal keys). Used as the independent check.
    /// </summary>
    public static List<List<string>> GroupAnagramsByCounts(List<string> words)
    {
        Dictionary<string, int> positions = new Dictionary<string, int>(StringComparer.Ordinal);
        List<List<string>> groups = new List<List<string>>();
        foreach (string word in words)
        {
            SortedDictionary<int, int> counts = new SortedDictionary<int, int>();
            foreach (int codePoint in CodePoints(word))
            {
                counts[codePoint] = counts.GetValueOrDefault(codePoint, 0) + 1;
            }
            StringBuilder countsKey = new StringBuilder();
            foreach (KeyValuePair<int, int> pair in counts)
            {
                countsKey.Append(pair.Key.ToString(CultureInfo.InvariantCulture)).Append(':')
                        .Append(pair.Value.ToString(CultureInfo.InvariantCulture)).Append(',');
            }
            string keyText = countsKey.ToString();
            if (!positions.TryGetValue(keyText, out int position))
            {
                position = groups.Count;
                positions[keyText] = position;
                groups.Add(new List<string>());
            }
            groups[position].Add(word);
        }
        return groups;
    }
}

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

    /// <summary>Collections.shuffle(list, rnd): for i = size down to 2, swap(i - 1, nextInt(i)).</summary>
    public void Shuffle<T>(List<T> list)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = NextInt(i);
            T temp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = temp;
        }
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

    private static string SortedLetters(string word)
    {
        char[] letters = word.ToCharArray();
        Array.Sort(letters);
        return new string(letters);
    }

    private static List<string> Strs(params string[] items)
    {
        return new List<string>(items);
    }

    private static List<List<string>> Groups(params List<string>[] groups)
    {
        return new List<List<string>>(groups);
    }

    private static bool GroupsEqual(List<List<string>> a, List<List<string>> b)
    {
        if (a.Count != b.Count)
        {
            return false;
        }
        for (int i = 0; i < a.Count; i++)
        {
            if (!a[i].SequenceEqual(b[i]))
            {
                return false;
            }
        }
        return true;
    }

    private static string Fmt(List<string> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static string Fmt(List<List<string>> groups)
    {
        return "[" + string.Join(", ", groups.Select(g => Fmt(g))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string> words = Strs("eat", "ate", "apt", "pat", "tea", "now");
        List<List<string>> result = GroupAnagrams.Compute(words);
        Check(1, GroupsEqual(result, Groups(Strs("eat", "ate", "tea"), Strs("apt", "pat"), Strs("now"))),
                "prompt example | Got: " + Fmt(result));

        List<List<string>> itemsList = Groups(
                Strs(), Strs("a"), Strs("", ""), Strs("ab", "ba", "ab"), Strs("abc", "abd"),
                Strs("Ab", "bA", "ab"), Strs("aab", "aba", "abb"));
        List<List<List<string>>> expecteds = new List<List<List<string>>>
        {
            Groups(), Groups(Strs("a")), Groups(Strs("", "")), Groups(Strs("ab", "ba", "ab")),
            Groups(Strs("abc"), Strs("abd")), Groups(Strs("Ab", "bA"), Strs("ab")),
            Groups(Strs("aab", "aba"), Strs("abb"))
        };
        int testNumber = 1;
        for (int i = 0; i < itemsList.Count; i++)
        {
            testNumber++;
            List<string> items = itemsList[i];
            List<List<string>> expected = expecteds[i];
            result = GroupAnagrams.Compute(items);
            Check(testNumber, GroupsEqual(result, expected) && GroupsEqual(expected, GroupAnagrams.GroupAnagramsByCounts(items)),
                    Fmt(items) + " | Expected: " + Fmt(expected) + ", Got: " + Fmt(result));
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(195);
        List<List<string>> bad = new List<List<string>>();
        for (int round = 0; round < 1500; round++)
        {
            List<string> roundItems = new List<string>();
            int count = rng.NextInt(13);
            for (int wordIndex = 0; wordIndex < count; wordIndex++)
            {
                StringBuilder roundWord = new StringBuilder();
                int length = rng.NextInt(5);
                for (int c = 0; c < length; c++)
                {
                    roundWord.Append("abc"[rng.NextInt(3)]);
                }
                roundItems.Add(roundWord.ToString());
            }
            result = GroupAnagrams.Compute(roundItems);
            List<string> flat = new List<string>();
            bool sameGroupOk = true;
            HashSet<string> keys = new HashSet<string>(StringComparer.Ordinal);
            foreach (List<string> group in result)
            {
                flat.AddRange(group);
                foreach (string member in group)
                {
                    sameGroupOk &= SortedLetters(member) == SortedLetters(group[0]);
                }
                keys.Add(SortedLetters(group[0]));
            }
            List<string> sortedItems = new List<string>(roundItems);
            flat.Sort(string.CompareOrdinal);
            sortedItems.Sort(string.CompareOrdinal);
            bool distinctGroupsOk = keys.Count == result.Count;
            if (!GroupsEqual(result, GroupAnagrams.GroupAnagramsByCounts(roundItems)) || !flat.SequenceEqual(sortedItems) || !sameGroupOk
                    || !distinctGroupsOk)
            {
                bad.Add(roundItems);
            }
        }
        Check(testNumber, bad.Count == 0, "1500 seeded random word lists: every word appears once, each group holds "
                + "true anagrams, no two groups are anagrams of each other, and the count-key method agrees | Bad: "
                + Fmt(bad.GetRange(0, Math.Min(1, bad.Count))));

        testNumber++;
        List<string> many = new List<string>();
        for (int i = 0; i < 50_000; i++)
        {
            List<char> letters = new List<char>();
            foreach (char letter in "abcdefghij".ToCharArray())
            {
                letters.Add(letter);
            }
            new JavaRandom(i % 500).Shuffle(letters);
            StringBuilder manyWord = new StringBuilder();
            for (int j = 0; j < 6; j++)
            {
                manyWord.Append(letters[j]);
            }
            many.Add(manyWord.ToString());
        }
        int placed = 0;
        foreach (List<string> placedGroup in GroupAnagrams.Compute(many))
        {
            placed += placedGroup.Count;
        }
        Check(testNumber, placed == 50_000, "50000 words are all placed");

        return failures > 0 ? 1 : 0;
    }
}
