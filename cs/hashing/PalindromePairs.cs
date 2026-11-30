/*
 * This problem was asked by Airbnb.
 *
 * Given a list of words, find all pairs of unique indices such that the
 * concatenation of the two words is a palindrome.
 *
 * For example, given the list ["code", "edoc", "da", "d"], return
 * [(0, 1), (1, 0), (2, 3)]
 *
 * (Each pair is returned as an int[] {i, j}; the result list is sorted.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Dcp_hashing_PalindromePairs;

public static class PalindromePairs
{
    private static bool IsPalindrome(string s)
    {
        for (int i = 0, j = s.Length - 1; i < j; i++, j--)
        {
            if (s[i] != s[j])
            {
                return false;
            }
        }
        return true;
    }

    private static string Reverse(string s)
    {
        char[] chars = s.ToCharArray();
        Array.Reverse(chars);
        return new string(chars);
    }

    /// <summary>
    /// Pairs are ordered: (i, j) means words[i] + words[j] is a palindrome, and both (0, 1) and (1, 0) are
    /// reported when both orders work. The words are assumed distinct (a duplicate word would collapse in the
    /// lookup table).
    ///
    /// For each word, try every split into (left, right). If left is itself a palindrome, then any
    /// other word equal to reverse(right), placed before this word, completes a palindrome:
    /// reverse(right) + left + right. Symmetrically, if right is a palindrome, a word equal to
    /// reverse(left) placed after works: left + right + reverse(left). The lookup is a hash map from
    /// word to index, so each candidate is O(1). Results are collected in a sorted set (some pairs are
    /// discovered from both sides) and returned in order.
    ///
    /// Time Complexity: O(n * k^2), where k is the maximum word length
    /// Space Complexity: O(n * k)
    /// </summary>
    public static List<int[]> Compute(List<string> words)
    {
        Dictionary<string, int> indexOf = new Dictionary<string, int>();
        for (int i = 0; i < words.Count; i++)
        {
            indexOf[words[i]] = i;
        }
        SortedSet<long> pairs = new SortedSet<long>();

        for (int i = 0; i < words.Count; i++)
        {
            string word = words[i];
            for (int cut = 0; cut <= word.Length; cut++)
            {
                string left = word.Substring(0, cut);
                string right = word.Substring(cut);
                if (IsPalindrome(left))
                {
                    if (indexOf.TryGetValue(Reverse(right), out int beforeIndex) && beforeIndex != i)
                    {
                        pairs.Add(Encode(beforeIndex, i));
                    }
                }
                if (IsPalindrome(right))
                {
                    if (indexOf.TryGetValue(Reverse(left), out int afterIndex) && afterIndex != i)
                    {
                        pairs.Add(Encode(i, afterIndex));
                    }
                }
            }
        }
        return Decode(pairs);
    }

    /// <summary>Independent O(n^2 * k) oracle used only to cross-check small inputs.</summary>
    public static List<int[]> ComputeBruteForce(List<string> words)
    {
        SortedSet<long> pairs = new SortedSet<long>();
        for (int i = 0; i < words.Count; i++)
        {
            for (int j = 0; j < words.Count; j++)
            {
                if (i != j && IsPalindrome(words[i] + words[j]))
                {
                    pairs.Add(Encode(i, j));
                }
            }
        }
        return Decode(pairs);
    }

    private static long Encode(int i, int j)
    {
        return ((long)i << 32) | (long)j;
    }

    private static List<int[]> Decode(SortedSet<long> sortedPairs)
    {
        List<int[]> result = new List<int[]>();
        foreach (long pair in sortedPairs)
        {
            result.Add(new int[] { (int)(pair >> 32), (int)pair });
        }
        return result;
    }
}

/// <summary>Exact java.util.Random 48-bit LCG so seeded tests reproduce Java's streams.</summary>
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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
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

    private static string Show(List<int[]> pairs)
    {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < pairs.Count; i++)
        {
            sb.Append(i > 0 ? ", " : "").Append('(').Append(pairs[i][0]).Append(", ").Append(pairs[i][1]).Append(')');
        }
        return sb.Append(']').ToString();
    }

    // Collections.shuffle(list, rnd) as implemented by Java.
    private static void Shuffle(List<string> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            string tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<List<string>> inputs = new List<List<string>>
        {
            new List<string> { "code", "edoc", "da", "d" },
            new List<string>(),
            new List<string> { "a" },
            new List<string> { "abc" },
            new List<string> { "bat", "tab", "cat" },
            new List<string> { "abcd", "dcba", "lls", "s", "sssll" },
            new List<string> { "a", "" },               // the empty word pairs with any palindrome, both orders
            new List<string> { "race", "car" },         // only one direction works: racecar, not carrace
        };
        string[] expecteds = { "[(0, 1), (1, 0), (2, 3)]", "[]", "[]", "[]", "[(0, 1), (1, 0)]",
            "[(0, 1), (1, 0), (2, 4), (3, 2)]", "[(0, 1), (1, 0)]", "[(0, 1)]" };

        int number = 0;
        for (int i = 0; i < inputs.Count; i++)
        {
            number++;
            string result = Show(PalindromePairs.Compute(inputs[i]));
            string shownWords = "[" + string.Join(", ", inputs[i]) + "]";
            Check(number, result == expecteds[i], $"words={shownWords} | Expected: {expecteds[i]}, Got: {result}");
        }

        number++;
        JavaRandom rng = new JavaRandom(8);
        int mismatches = 0;
        string alphabet = "ab";
        for (int round = 0; round < 300; round++)
        {
            HashSet<string> pool = new HashSet<string>();
            int draws = rng.NextInt(9);
            for (int d = 0; d < draws; d++)
            {
                StringBuilder sb = new StringBuilder();
                int length = rng.NextInt(5);
                for (int c = 0; c < length; c++)
                {
                    sb.Append(alphabet[rng.NextInt(alphabet.Length)]);
                }
                pool.Add(sb.ToString());
            }
            List<string> words = new List<string>(pool);
            Shuffle(words, rng);
            if (Show(PalindromePairs.Compute(words)) != Show(PalindromePairs.ComputeBruteForce(words)))
            {
                mismatches++;
            }
        }
        Check(number, mismatches == 0, $"300 seeded random distinct-word lists match the brute-force oracle | Mismatches: {mismatches}");

        return failures > 0 ? 1 : 0;
    }
}
