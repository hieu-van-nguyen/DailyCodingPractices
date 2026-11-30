/*
 * This problem was asked by Airbnb.
 *
 * You come across a dictionary of sorted words in a language you've never
 * seen before. Write a program that returns the correct order of letters in
 * this language.
 *
 * For example, given ['xww', 'wxyz', 'wxyw', 'ywx', 'ywz'], you should
 * return ['x', 'z', 'w', 'y']
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_graph_AlienDictionary;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeded tests reproduce Java's streams.</summary>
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
        return (int)(seed >>> (48 - bits));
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

    /// <summary>Collections.shuffle(list, rnd): for i = size down to 2, swap(i - 1, nextInt(i)).</summary>
    public void Shuffle<T>(List<T> list)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }
}

public static class AlienDictionary
{
    /// <summary>
    /// Each pair of ADJACENT words reveals at most one ordering fact: at the first position where they differ,
    /// the letter in the earlier word comes before the letter in the later one. Letters after that position say
    /// nothing. Collect these facts as edges, then topologically sort the letters (Kahn's algorithm). Letters
    /// never compared with anything are still part of the language and are placed by their first appearance in
    /// the words, which also decides ties between independent letters, so the output is deterministic.
    ///
    /// Throws ArgumentException for an impossible dictionary: a word followed by its own proper
    /// prefix ("abc" before "ab" can't be sorted), or facts that contradict each other (a cycle).
    ///
    /// Time Complexity: O(total characters)
    /// Space Complexity: O(alphabet size^2) in the worst case for edges
    /// </summary>
    public static List<char> AlienOrder(List<string> words)
    {
        Dictionary<char, int> position = new Dictionary<char, int>();      // first-appearance order
        List<char> letters = new List<char>();
        foreach (string word in words)
        {
            foreach (char ch in word)
            {
                if (!position.ContainsKey(ch))
                {
                    position[ch] = position.Count;
                    letters.Add(ch);
                }
            }
        }
        Dictionary<char, HashSet<char>> after = new Dictionary<char, HashSet<char>>();
        Dictionary<char, int> inDegree = new Dictionary<char, int>();
        foreach (char ch in letters)
        {
            after[ch] = new HashSet<char>();
            inDegree[ch] = 0;
        }

        for (int i = 0; i + 1 < words.Count; i++)
        {
            string earlier = words[i];
            string later = words[i + 1];
            int common = Math.Min(earlier.Length, later.Length);
            bool differed = false;
            for (int j = 0; j < common; j++)
            {
                char a = earlier[j];
                char b = later[j];
                if (a != b)
                {
                    if (after[a].Add(b))
                    {
                        inDegree[b] = inDegree[b] + 1;
                    }
                    differed = true;
                    break;
                }
            }
            if (!differed && earlier.Length > later.Length)
            {
                throw new ArgumentException("\"" + earlier + "\" cannot come before its own prefix \"" + later + "\"");
            }
        }

        Queue<char> queue = new Queue<char>();
        foreach (char ch in letters)
        {
            if (inDegree[ch] == 0)
            {
                queue.Enqueue(ch);
            }
        }
        List<char> order = new List<char>();
        while (queue.Count > 0)
        {
            char current = queue.Dequeue();
            order.Add(current);
            List<char> successors = new List<char>(after[current]);
            // Positions are distinct, so this comparison is a strict total order (no ties to keep stable).
            successors.Sort((x, y) => position[x].CompareTo(position[y]));
            foreach (char next in successors)
            {
                int degree = inDegree[next] - 1;
                inDegree[next] = degree;
                if (degree == 0)
                {
                    queue.Enqueue(next);
                }
            }
        }

        if (order.Count != letters.Count)
        {
            throw new ArgumentException("the ordering facts contradict each other");
        }
        return order;
    }

    /// <summary>Independent check: are the words in non-decreasing order when letters are ranked by order?</summary>
    public static bool IsSortedUnder(List<string> words, List<char> order)
    {
        Dictionary<char, int> rank = new Dictionary<char, int>();
        for (int i = 0; i < order.Count; i++)
        {
            rank[order[i]] = i;
        }
        for (int i = 0; i + 1 < words.Count; i++)
        {
            if (CompareByRank(words[i], words[i + 1], rank) > 0)
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>Lexicographic comparison of the rank sequences (a shorter prefix sorts first), like Python list comparison.</summary>
    internal static int CompareByRank(string a, string b, Dictionary<char, int> rank)
    {
        int common = Math.Min(a.Length, b.Length);
        for (int i = 0; i < common; i++)
        {
            int c = rank[a[i]].CompareTo(rank[b[i]]);
            if (c != 0)
            {
                return c;
            }
        }
        return a.Length.CompareTo(b.Length);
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

    private static List<char> Chars(string s)
    {
        List<char> result = new List<char>();
        foreach (char ch in s)
        {
            result.Add(ch);
        }
        return result;
    }

    private static string Fmt(List<char> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string> words = new List<string> { "xww", "wxyz", "wxyw", "ywx", "ywz" };
        List<char> result = AlienDictionary.AlienOrder(words);
        Check(1, result.SequenceEqual(Chars("xzwy")), "prompt example | Expected: [x, z, w, y], Got: " + Fmt(result));

        Check(2, AlienDictionary.AlienOrder(new List<string>()).Count == 0, "no words");
        Check(3, AlienDictionary.AlienOrder(new List<string> { "abc" }).SequenceEqual(Chars("abc")), "one word: letters in order of appearance");

        List<string> classic = new List<string> { "wrt", "wrf", "er", "ett", "rftt" };
        result = AlienDictionary.AlienOrder(classic);
        bool ok = result.SequenceEqual(Chars("wertf")) && AlienDictionary.IsSortedUnder(classic, result);
        Check(4, ok, "classic example | Expected: [w, e, r, t, f], Got: " + Fmt(result));

        result = AlienDictionary.AlienOrder(new List<string> { "abc", "abd" });
        Check(5, result.SequenceEqual(Chars("abcd")), "only c < d is known; the rest keeps first-appearance order | Got: " + Fmt(result));

        result = AlienDictionary.AlienOrder(new List<string> { "ab", "abc" });
        Check(6, result.SequenceEqual(Chars("abc")), "a prefix may come before the longer word | Got: " + Fmt(result));

        string[] names = { "a word before its own prefix", "a cycle (a < b < a)", "a three-letter cycle" };
        List<List<string>> impossible = new List<List<string>>
        {
            new List<string> { "abc", "ab" },
            new List<string> { "ab", "ba", "ab" },
            new List<string> { "a", "b", "c", "a" },
        };
        for (int i = 0; i < impossible.Count; i++)
        {
            bool threw = false;
            try
            {
                AlienDictionary.AlienOrder(impossible[i]);
            }
            catch (ArgumentException)
            {
                threw = true;
            }
            Check(7 + i, threw, names[i] + " raises IllegalArgumentException");
        }

        JavaRandom rng = new JavaRandom(45);
        int bad = 0;
        for (int round = 0; round < 400; round++)
        {
            List<char> shuffled = Chars("abcdef");
            rng.Shuffle(shuffled);
            List<char> alphabet = shuffled.GetRange(0, rng.NextInt(6) + 1);
            Dictionary<char, int> rank = new Dictionary<char, int>();
            for (int i = 0; i < alphabet.Count; i++)
            {
                rank[alphabet[i]] = i;
            }
            List<string> sortedWords = new List<string>();            // insertion-ordered distinct words
            HashSet<string> generated = new HashSet<string>();
            int wordCount = rng.NextInt(9);
            for (int w = 0; w < wordCount; w++)
            {
                StringBuilder sb = new StringBuilder();
                int len = rng.NextInt(4) + 1;
                for (int c = 0; c < len; c++)
                {
                    sb.Append(alphabet[rng.NextInt(alphabet.Count)]);
                }
                string candidate = sb.ToString();
                if (generated.Add(candidate))
                {
                    sortedWords.Add(candidate);
                }
            }
            // Words are distinct, so no two compare equal and the (unstable) sort is deterministic.
            sortedWords.Sort((x, y) => AlienDictionary.CompareByRank(x, y, rank));
            List<char> order = AlienDictionary.AlienOrder(sortedWords);
            SortedSet<char> used = new SortedSet<char>();
            foreach (string word in sortedWords)
            {
                foreach (char ch in word)
                {
                    used.Add(ch);
                }
            }
            List<char> sortedOrder = new List<char>(order);
            sortedOrder.Sort();
            if (!sortedOrder.SequenceEqual(used) || !AlienDictionary.IsSortedUnder(sortedWords, order))
            {
                bad++;
            }
        }
        Check(10, bad == 0, "400 seeded random dictionaries: the order contains every letter and sorts the words | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
