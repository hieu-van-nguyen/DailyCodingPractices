/*
 * This problem was asked by Google.
 *
 * You are given a set of synonyms, such as (big, large) and (eat, consume).
 *
 * Using this set, determine if two sentences with the same number of words
 * are equivalent.
 *
 * For example, the following two sentences are equivalent:
 *
 * "He wants to eat food."
 * "He wants to consume food."
 * Note that the synonyms (a, b) and (a, c) do not necessarily imply (b, c):
 * consider the case of (coach, bus) and (coach, teacher).
 *
 * Follow-up: what if we can assume that (a, b) and (a, c) do in fact imply (b,
 * c)?
 *
 * (Synonym pairs are passed as a string[][] of two-element arrays; EquivalentTransitive answers the follow-up.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Dcp_hashing_SynonymSentences;

public static class SynonymSentences
{
    private static readonly Regex Word = new Regex("[a-z0-9']+", RegexOptions.CultureInvariant);

    /// <summary>Lower-cased words of a sentence; punctuation is dropped ("food." is "food").</summary>
    public static List<string> WordsOf(string sentence)
    {
        List<string> words = new List<string>();
        foreach (Match match in Word.Matches(sentence.ToLowerInvariant()))
        {
            words.Add(match.Value);
        }
        return words;
    }

    /// <summary>Unordered pair key: the two lower-cased words in sorted order.</summary>
    private static (string, string) PairKey(string a, string b)
    {
        return string.CompareOrdinal(a, b) <= 0 ? (a, b) : (b, a);
    }

    private static HashSet<(string, string)> PairSet(string[][] synonyms)
    {
        HashSet<(string, string)> result = new HashSet<(string, string)>();
        foreach (string[] pair in synonyms)
        {
            result.Add(PairKey(pair[0].ToLowerInvariant(), pair[1].ToLowerInvariant()));
        }
        return result;
    }

    /// <summary>
    /// Two sentences are equivalent when they have the same number of words and, position by position, the two
    /// words are identical or are listed together as a synonym pair. Synonymy here is NOT transitive: with
    /// (coach, bus) and (coach, teacher), "bus" and "teacher" are not synonyms of each other, so only the listed
    /// pairs count. The pairs are kept in a set of unordered pairs so each check is O(1), and the relation is
    /// symmetric ((a, b) also means (b, a)). Case and punctuation are ignored.
    ///
    /// Time Complexity: O(S + n), S = number of synonym pairs, n = words
    /// Space Complexity: O(S)
    /// </summary>
    public static bool Equivalent(string first, string second, string[][] synonyms)
    {
        HashSet<(string, string)> pairSet = PairSet(synonyms);
        List<string> a = WordsOf(first);
        List<string> b = WordsOf(second);
        if (a.Count != b.Count)
        {
            return false;
        }
        for (int i = 0; i < a.Count; i++)
        {
            string x = a[i];
            string y = b[i];
            if (x != y && !pairSet.Contains(PairKey(x, y)))
            {
                return false;
            }
        }
        return true;
    }

    private sealed class UnionFind
    {
        private readonly Dictionary<string, string> parent = new Dictionary<string, string>();

        public string Find(string item)
        {
            parent.TryAdd(item, item);
            string root = item;
            while (parent[root] != root)
            {
                root = parent[root];
            }
            string current = item;
            while (parent[current] != root)
            {
                string next = parent[current];
                parent[current] = root;
                current = next;
            }
            return root;
        }

        public void Union(string a, string b)
        {
            string rootA = Find(a);
            string rootB = Find(b);
            parent[rootA] = rootB;
        }
    }

    /// <summary>
    /// The follow-up: if (a, b) and (a, c) imply (b, c), synonymy is an equivalence relation, so words fall into
    /// groups of mutual synonyms. A union-find structure merges the words of every pair into one group
    /// (near-constant time per operation, no graph search needed), and two words match when they have the same
    /// group representative. Everything else is as above.
    ///
    /// Time Complexity: O((S + n) * alpha)
    /// Space Complexity: O(S)
    /// </summary>
    public static bool EquivalentTransitive(string first, string second, string[][] synonyms)
    {
        UnionFind groups = new UnionFind();
        foreach (string[] pair in synonyms)
        {
            groups.Union(pair[0].ToLowerInvariant(), pair[1].ToLowerInvariant());
        }
        List<string> xWords = WordsOf(first);
        List<string> yWords = WordsOf(second);
        if (xWords.Count != yWords.Count)
        {
            return false;
        }
        for (int i = 0; i < xWords.Count; i++)
        {
            string x = xWords[i];
            string y = yWords[i];
            if (x != y && groups.Find(x) != groups.Find(y))
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>Independent oracle: build the synonym graph and either look at direct neighbours or search for a path.</summary>
    public static bool EquivalentByGraphSearch(string first, string second, string[][] synonyms, bool transitive)
    {
        Dictionary<string, HashSet<string>> graph = new Dictionary<string, HashSet<string>>();
        foreach (string[] pair in synonyms)
        {
            string left = pair[0].ToLowerInvariant();
            string right = pair[1].ToLowerInvariant();
            if (!graph.TryGetValue(left, out HashSet<string>? leftNeighbours))
            {
                leftNeighbours = new HashSet<string>();
                graph[left] = leftNeighbours;
            }
            leftNeighbours.Add(right);
            if (!graph.TryGetValue(right, out HashSet<string>? rightNeighbours))
            {
                rightNeighbours = new HashSet<string>();
                graph[right] = rightNeighbours;
            }
            rightNeighbours.Add(left);
        }
        List<string> a = WordsOf(first);
        List<string> b = WordsOf(second);
        if (a.Count != b.Count)
        {
            return false;
        }
        for (int i = 0; i < a.Count; i++)
        {
            if (!Related(graph, a[i], b[i], transitive))
            {
                return false;
            }
        }
        return true;
    }

    private static bool Related(Dictionary<string, HashSet<string>> graph, string x, string y, bool transitive)
    {
        if (x == y)
        {
            return true;
        }
        if (!transitive)
        {
            return graph.TryGetValue(x, out HashSet<string>? direct) && direct.Contains(y);
        }
        HashSet<string> seen = new HashSet<string> { x };
        Stack<string> stack = new Stack<string>();
        stack.Push(x);
        while (stack.Count > 0)
        {
            string popped = stack.Pop();
            if (!graph.TryGetValue(popped, out HashSet<string>? neighbours))
            {
                continue;
            }
            foreach (string neighbour in neighbours)
            {
                if (neighbour == y)
                {
                    return true;
                }
                if (seen.Add(neighbour))
                {
                    stack.Push(neighbour);
                }
            }
        }
        return false;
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

    private static string RandomSentence(JavaRandom rng, string[] vocabulary)
    {
        int count = rng.NextInt(4);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < count; i++)
        {
            sb.Append(i > 0 ? " " : "").Append(vocabulary[rng.NextInt(vocabulary.Length)]);
        }
        return sb.ToString();
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[][] synonyms = { new string[] { "big", "large" }, new string[] { "eat", "consume" } };
        string first = "He wants to eat food.";
        string second = "He wants to consume food.";
        Check(1, SynonymSentences.Equivalent(first, second, synonyms), "prompt example: eat / consume | Expected: true");
        Check(2, SynonymSentences.Equivalent(second, first, synonyms), "the relation is symmetric");
        Check(3, SynonymSentences.Equivalent("A big dog.", "A large dog.", synonyms) && !SynonymSentences.Equivalent("A big dog.", "A tiny dog.", synonyms),
                "big / large works, big / tiny does not");
        Check(4, !SynonymSentences.Equivalent("He eats", "He eats food", synonyms), "different numbers of words are never equivalent");
        Check(5, SynonymSentences.Equivalent("The BIG one!", "the Large ONE", synonyms), "case and punctuation are ignored");
        Check(6, SynonymSentences.Equivalent("same words", "same words", new string[0][]) && SynonymSentences.Equivalent("", "", new string[0][]),
                "identical sentences need no synonyms; two empty sentences match");

        string[][] coach = { new string[] { "coach", "bus" }, new string[] { "coach", "teacher" } };
        bool direct = SynonymSentences.Equivalent("take the bus", "take the teacher", coach);
        bool transitive = SynonymSentences.EquivalentTransitive("take the bus", "take the teacher", coach);
        Check(7, !direct && transitive,
                "the prompt's coach example: bus / teacher are NOT equivalent directly, but are in the transitive follow-up");
        Check(8, SynonymSentences.Equivalent("a coach", "a bus", coach) && SynonymSentences.Equivalent("a coach", "a teacher", coach)
                        && SynonymSentences.EquivalentTransitive("a bus", "a coach", coach),
                "the listed pairs themselves work in both versions");

        string[][] chain = { new string[] { "a", "b" }, new string[] { "b", "c" }, new string[] { "c", "d" } };
        Check(9, SynonymSentences.EquivalentTransitive("a", "d", chain) && !SynonymSentences.Equivalent("a", "d", chain),
                "a chain a-b-c-d links a and d only in the transitive version");

        JavaRandom rng = new JavaRandom(152);
        string[] vocabulary = new string[8];
        for (int i = 0; i < vocabulary.Length; i++)
        {
            vocabulary[i] = "w" + i;
        }
        int bad = 0;
        for (int round = 0; round < 1500; round++)
        {
            string[][] pairs = new string[rng.NextInt(7)][];
            for (int p = 0; p < pairs.Length; p++)
            {
                int i = rng.NextInt(vocabulary.Length);
                int j = rng.NextInt(vocabulary.Length - 1);
                if (j >= i)
                {
                    j++;                                   // two distinct words, like sampling without replacement
                }
                pairs[p] = new string[] { vocabulary[i], vocabulary[j] };
            }
            string s1 = RandomSentence(rng, vocabulary);
            string s2 = RandomSentence(rng, vocabulary);
            if (SynonymSentences.Equivalent(s1, s2, pairs) != SynonymSentences.EquivalentByGraphSearch(s1, s2, pairs, false)
                    || SynonymSentences.EquivalentTransitive(s1, s2, pairs) != SynonymSentences.EquivalentByGraphSearch(s1, s2, pairs, true))
            {
                bad++;
            }
        }
        Check(10, bad == 0, $"1500 seeded random sentence pairs: both versions match a graph-search oracle | Bad: {bad}");

        return failures > 0 ? 1 : 0;
    }
}
