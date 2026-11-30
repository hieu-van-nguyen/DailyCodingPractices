/*
 * This problem was asked by Pivotal.
 *
 * A step word is formed by taking a given word, adding a letter, and
 * anagramming the result. For example, starting with the word "APPLE", you
 * can add an "A" and anagram to get "APPEAL".
 *
 * Given a dictionary of words and an input word, create a function that
 * returns all valid step words.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_hashing_StepWords;

public static class StepWords
{
    /// <summary>The Unicode code points of a string (a surrogate pair is one code point; a lone surrogate is itself).</summary>
    private static List<int> CodePoints(string s)
    {
        List<int> result = new List<int>();
        int index = 0;
        while (index < s.Length)
        {
            if (char.IsHighSurrogate(s[index]) && index + 1 < s.Length && char.IsLowSurrogate(s[index + 1]))
            {
                result.Add(char.ConvertToUtf32(s[index], s[index + 1]));
                index += 2;
            }
            else
            {
                result.Add(s[index]);
                index += 1;
            }
        }
        return result;
    }

    private static Dictionary<int, int> LetterCounts(string s)
    {
        Dictionary<int, int> counts = new Dictionary<int, int>();
        foreach (int cp in CodePoints(s.ToLowerInvariant()))
        {
            counts[cp] = counts.GetValueOrDefault(cp) + 1;
        }
        return counts;
    }

    /// <summary>
    /// A dictionary word is a step word of word exactly when it is one letter longer and its multiset of
    /// letters contains all of the input's letters plus one extra. Compare letter counts rather than trying
    /// every added letter and every anagram: subtracting the input's counts from the candidate's must leave
    /// exactly one letter, and the input must have nothing left over. An anagram may be the identity
    /// arrangement, so "APPLES" (APPLE plus S, in order) counts.
    ///
    /// Matching is case-insensitive; words are returned as spelled in the dictionary, in dictionary order,
    /// without duplicates.
    ///
    /// Time Complexity: O(D * L) for D dictionary words of length about L
    /// Space Complexity: O(alphabet) per comparison
    /// </summary>
    public static List<string> Compute(List<string> dictionary, string word)
    {
        Dictionary<int, int> target = LetterCounts(word);
        int size = CodePoints(word).Count + 1;
        List<string> found = new List<string>();
        HashSet<string> seen = new HashSet<string>();
        foreach (string candidate in dictionary)
        {
            if (CodePoints(candidate).Count != size || seen.Contains(candidate))
            {
                continue;
            }
            Dictionary<int, int> counts = LetterCounts(candidate);
            bool targetCovered = true;                           // target - counts is empty
            foreach (KeyValuePair<int, int> entry in target)
            {
                if (counts.GetValueOrDefault(entry.Key, 0) < entry.Value)
                {
                    targetCovered = false;
                    break;
                }
            }
            int extra = 0;                                       // sum of (counts - target)
            foreach (KeyValuePair<int, int> entry in counts)
            {
                extra += Math.Max(0, entry.Value - target.GetValueOrDefault(entry.Key, 0));
            }
            if (targetCovered && extra == 1)
            {
                found.Add(candidate);
                seen.Add(candidate);
            }
        }
        return found;
    }

    private static string SortedLetters(string s)
    {
        int[] codePoints = CodePoints(s.ToLowerInvariant()).ToArray();
        Array.Sort(codePoints);
        StringBuilder sb = new StringBuilder();
        foreach (int cp in codePoints)
        {
            if (cp >= 0xD800 && cp <= 0xDFFF)
            {
                sb.Append((char)cp);
            }
            else
            {
                sb.Append(char.ConvertFromUtf32(cp));
            }
        }
        return sb.ToString();
    }

    /// <summary>Independent oracle: add each letter a-z to the word, sort the letters, and compare with sorted dictionary words.</summary>
    public static List<string> ComputeByTryingLetters(List<string> dictionary, string word)
    {
        HashSet<string> reachable = new HashSet<string>();
        for (char letter = 'a'; letter <= 'z'; letter++)
        {
            reachable.Add(SortedLetters(word.ToLowerInvariant() + letter));
        }
        List<string> found = new List<string>();
        HashSet<string> seen = new HashSet<string>();
        foreach (string candidate in dictionary)
        {
            if (reachable.Contains(SortedLetters(candidate))
                    && CodePoints(candidate).Count == CodePoints(word).Count + 1
                    && !seen.Contains(candidate))
            {
                found.Add(candidate);
                seen.Add(candidate);
            }
        }
        return found;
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

    private static string Fmt(List<string> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string> dictionary = new List<string> { "APPEAL", "APPLES", "APPLE", "LAPPED", "PAPALE", "ORANGE", "PEAL", "PAPERS", "APPLY" };
        List<string> result = StepWords.Compute(dictionary, "APPLE");
        List<string> expected = new List<string> { "APPEAL", "APPLES", "LAPPED", "PAPALE" };
        Check(1, result.SequenceEqual(expected), $"prompt word APPLE (APPEAL = APPLE + A) | Expected: {Fmt(expected)}, Got: {Fmt(result)}");

        result = StepWords.Compute(new List<string> { "ABC", "ABCD", "ABDC", "XBCD", "ABCDE" }, "ABC");
        Check(2, result.SequenceEqual(new List<string> { "ABCD", "ABDC" }), $"same letters plus D, in any order | Got: {Fmt(result)}");

        Check(3, StepWords.Compute(dictionary, "ZZZZ").Count == 0, "no step words");
        Check(4, StepWords.Compute(new List<string>(), "APPLE").Count == 0, "empty dictionary");

        result = StepWords.Compute(new List<string> { "aa", "ab", "ba" }, "a");
        Check(5, result.SequenceEqual(new List<string> { "aa", "ab", "ba" }), $"a one-letter word | Got: {Fmt(result)}");

        result = StepWords.Compute(new List<string> { "Apples", "APPLES", "apples" }, "apple");
        Check(6, result.SequenceEqual(new List<string> { "Apples", "APPLES", "apples" }), $"case-insensitive, original spelling kept | Got: {Fmt(result)}");

        result = StepWords.Compute(new List<string> { "APPLES", "APPLES" }, "APPLE");
        Check(7, result.SequenceEqual(new List<string> { "APPLES" }), $"duplicates in the dictionary appear once | Got: {Fmt(result)}");

        bool ok = StepWords.Compute(new List<string> { "ABB" }, "AB").SequenceEqual(new List<string> { "ABB" })
                && StepWords.Compute(new List<string> { "AAB" }, "AB").SequenceEqual(new List<string> { "AAB" })
                && StepWords.Compute(new List<string> { "ABC" }, "AA").Count == 0;
        Check(8, ok, "repeated letters need the right counts (ABB from AB, but not ABC from AA)");

        JavaRandom rng = new JavaRandom(94);
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            StringBuilder sb = new StringBuilder();
            int length = rng.NextInt(4) + 1;
            for (int i = 0; i < length; i++)
            {
                sb.Append("abc"[rng.NextInt(3)]);
            }
            string word = sb.ToString();
            List<string> words = new List<string>();
            for (int w = 0; w < 12; w++)
            {
                StringBuilder candidate = new StringBuilder();
                int candidateLength = rng.NextInt(6) + 1;
                for (int i = 0; i < candidateLength; i++)
                {
                    candidate.Append("abcd"[rng.NextInt(4)]);
                }
                words.Add(candidate.ToString());
            }
            if (!StepWords.Compute(words, word).SequenceEqual(StepWords.ComputeByTryingLetters(words, word)))
            {
                bad++;
            }
        }
        Check(9, bad == 0, $"500 seeded random cases match the add-a-letter-and-sort oracle | Bad: {bad}");

        return failures > 0 ? 1 : 0;
    }
}
