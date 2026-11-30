/*
 * This problem was asked by Dropbox.
 *
 * Given a list of words, determine whether the words can be chained to form
 * a circle. A word X can be placed in front of another word Y in a circle if
 * the last character of X is same as the first character of Y.
 *
 * For example, the words ['chair', 'height', 'racket', touch', 'tunic'] can
 * form the following circle: chair --> racket --> touch --> height --> tunic
 * --> chair
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_graph_WordCircle;

public static class WordCircle
{
    private record Step(int Letter, int Via);

    private static int CodePointAt(string s, int index)
    {
        char c = s[index];
        if (char.IsHighSurrogate(c) && index + 1 < s.Length && char.IsLowSurrogate(s[index + 1]))
        {
            return char.ConvertToUtf32(c, s[index + 1]);
        }
        return c;
    }

    private static int CodePointBefore(string s, int index)
    {
        char c = s[index - 1];
        if (char.IsLowSurrogate(c) && index - 2 >= 0 && char.IsHighSurrogate(s[index - 2]))
        {
            return char.ConvertToUtf32(s[index - 2], c);
        }
        return c;
    }

    /// <summary>
    /// Model every word as a directed edge from its first letter to its last letter (letters are Unicode code
    /// points). Chaining all the words into a circle is then an Eulerian circuit: a closed walk that uses every
    /// edge exactly once. Such a circuit exists exactly when
    /// (1) every letter has as many words starting with it as ending with it (in-degree equals out-degree),
    /// and (2) all the words are connected to one another through shared letters.
    /// When both hold, Hierholzer's algorithm builds the circuit: walk along unused edges until stuck (back at
    /// the start, because degrees balance), and splice in sub-loops while backing out.
    ///
    /// Returns the words in circle order (the last word's final letter equals the first word's first letter),
    /// or null if no circle exists. The circle starts with the first word of the input. An empty list returns
    /// null (there is nothing to form a circle with), and an empty (or null) string in the list raises
    /// ArgumentException.
    ///
    /// Time Complexity: O(n) edges and letters
    /// Space Complexity: O(n)
    /// </summary>
    public static List<string>? Compute(List<string> words)
    {
        foreach (string word in words)
        {
            if (word == null || word.Length == 0)
            {
                throw new ArgumentException("words must not be empty");
            }
        }
        if (words.Count == 0)
        {
            return null;
        }

        var balance = new Dictionary<int, int>();
        var adjacent = new Dictionary<int, List<int>>();
        for (int index = 0; index < words.Count; index++)
        {
            string word = words[index];
            int first = CodePointAt(word, 0);
            int last = CodePointBefore(word, word.Length);
            balance[first] = balance.GetValueOrDefault(first, 0) + 1;
            balance[last] = balance.GetValueOrDefault(last, 0) - 1;
            if (!adjacent.TryGetValue(first, out List<int>? list))
            {
                list = new List<int>();
                adjacent[first] = list;
            }
            list.Add(index);
        }
        foreach (int value in balance.Values)
        {
            if (value != 0)
            {
                return null;
            }
        }

        var stack = new Stack<Step>();
        stack.Push(new Step(CodePointAt(words[0], 0), -1));
        var circuit = new List<int>();
        while (stack.Count > 0)
        {
            Step top = stack.Peek();
            if (adjacent.TryGetValue(top.Letter, out List<int>? unused) && unused.Count > 0)
            {
                int index = unused[unused.Count - 1];
                unused.RemoveAt(unused.Count - 1);
                string word = words[index];
                stack.Push(new Step(CodePointBefore(word, word.Length), index));
            }
            else
            {
                stack.Pop();
                if (top.Via != -1)
                {
                    circuit.Add(top.Via);
                }
            }
        }

        if (circuit.Count != words.Count)
        {
            return null;                              // some words are not connected to the rest
        }
        var result = new List<string>();
        for (int i = circuit.Count - 1; i >= 0; i--)
        {
            result.Add(words[circuit[i]]);
        }
        return result;
    }

    public static bool CanFormCircle(List<string> words)
    {
        return Compute(words) != null;
    }

    /// <summary>Independent oracle: try every ordering of the words and test the circle condition.</summary>
    public static bool CanFormCircleBruteForce(List<string> words)
    {
        if (words.Count == 0)
        {
            return false;
        }
        return AnyOrderingCloses(words, new List<string>(), new bool[words.Count]);
    }

    private static bool AnyOrderingCloses(List<string> words, List<string> order, bool[] used)
    {
        int n = words.Count;
        if (order.Count == n)
        {
            for (int i = 0; i < n; i++)
            {
                string current = order[i];
                string next = order[(i + 1) % n];
                if (CodePointBefore(current, current.Length) != CodePointAt(next, 0))
                {
                    return false;
                }
            }
            return true;
        }
        for (int i = 0; i < n; i++)
        {
            if (!used[i])
            {
                used[i] = true;
                order.Add(words[i]);
                bool found = AnyOrderingCloses(words, order, used);
                order.RemoveAt(order.Count - 1);
                used[i] = false;
                if (found)
                {
                    return true;
                }
            }
        }
        return false;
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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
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

    /// <summary>Java-style list text: [a, b, c], or "null".</summary>
    private static string Fmt(List<string>? list)
    {
        return list == null ? "null" : "[" + string.Join(", ", list) + "]";
    }

    private static bool SameList(List<string>? left, List<string>? right)
    {
        if (left == null || right == null)
        {
            return left == null && right == null;
        }
        return left.SequenceEqual(right);
    }

    private static List<string> L(params string[] items)
    {
        return new List<string>(items);
    }

    private static bool IsValidCircle(List<string> words, List<string> circle)
    {
        var sortedWords = new List<string>(words);
        var sortedCircle = new List<string>(circle);
        sortedWords.Sort(string.CompareOrdinal);
        sortedCircle.Sort(string.CompareOrdinal);
        if (!sortedWords.SequenceEqual(sortedCircle))
        {
            return false;
        }
        for (int i = 0; i < circle.Count; i++)
        {
            string current = circle[i];
            string next = circle[(i + 1) % circle.Count];
            if (current[current.Length - 1] != next[0])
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

        List<string> words = L("chair", "height", "racket", "touch", "tunic");
        List<string>? circle = WordCircle.Compute(words);
        bool ok = circle != null && IsValidCircle(words, circle) && circle[0] == "chair";
        Check(1, ok, "prompt example | Got: " + Fmt(circle));

        Check(2, WordCircle.Compute(L("ab", "bc", "cd")) == null,
                "a chain that does not close | Expected: null");
        Check(3, WordCircle.Compute(L("ab", "bc", "ca")) != null, "a triangle of letters | Expected: a circle");
        Check(4, SameList(L("aba"), WordCircle.Compute(L("aba"))),
                "a word that starts and ends with the same letter is a circle by itself");
        Check(5, WordCircle.Compute(L("ab")) == null, "a lone word with different ends | Expected: null");
        Check(6, WordCircle.Compute(L()) == null, "empty list | Expected: null");

        // Degrees are balanced, but {a, b} and {c, d} never meet: two separate circles, not one.
        Check(7, WordCircle.Compute(L("ab", "ba", "cd", "dc")) == null, "balanced degrees but disconnected | Expected: null");

        words = L("ab", "ba", "ab", "ba");
        circle = WordCircle.Compute(words);
        Check(8, circle != null && IsValidCircle(words, circle), "repeated words are used once each | Got: " + Fmt(circle));

        // A figure of eight: two loops sharing the letter 'a' must be spliced together.
        words = L("ab", "ba", "ac", "ca");
        circle = WordCircle.Compute(words);
        Check(9, circle != null && IsValidCircle(words, circle),
                "two loops through one letter are spliced into one circle | Got: " + Fmt(circle));

        bool raised = false;
        try
        {
            WordCircle.Compute(L("ab", ""));
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(10, raised, "empty word raises ArgumentException");

        var rng = new JavaRandom(65);
        int bad = 0;
        var outcomes = new HashSet<bool>();
        string firstBad = "";
        string alphabet = "abc";
        for (int round = 0; round < 500; round++)
        {
            int count = rng.NextInt(7);
            var random = new List<string>();
            for (int w = 0; w < count; w++)
            {
                var sb = new StringBuilder();
                int length = 1 + rng.NextInt(3);
                for (int c = 0; c < length; c++)
                {
                    sb.Append(alphabet[rng.NextInt(alphabet.Length)]);
                }
                random.Add(sb.ToString());
            }
            List<string>? foundCircle = WordCircle.Compute(random);
            outcomes.Add(foundCircle != null);
            if ((foundCircle != null) != WordCircle.CanFormCircleBruteForce(random)
                    || (foundCircle != null && !IsValidCircle(random, foundCircle)))
            {
                if (bad == 0)
                {
                    firstBad = Fmt(random);
                }
                bad++;
            }
        }
        Check(11, bad == 0 && outcomes.Count == 2 && outcomes.Contains(true) && outcomes.Contains(false),
                "500 seeded random word lists match an all-orderings search; every circle returned is valid | Bad: "
                        + bad + " " + firstBad);

        // Extra (beyond the Python suite): a long chain of words closing into one big circle.
        var ring = new List<string>();
        int size = 50_000;
        string[] starts = { "a", "b", "c" };
        string[] ends = { "b", "c", "a" };
        for (int i = 0; i < size; i++)
        {
            ring.Add(starts[i % 3] + ends[i % 3]);
        }
        bool ringOk;
        if (size % 3 == 2)
        {
            ringOk = WordCircle.Compute(ring) == null;
        }
        else
        {
            List<string>? ringCircle = WordCircle.Compute(ring);
            ringOk = ringCircle != null && IsValidCircle(ring, ringCircle);
        }
        Check(12, ringOk,
                "50000 words around the letters a, b, c are chained (or rejected when the cycle does not close)");

        return failures > 0 ? 1 : 0;
    }
}
