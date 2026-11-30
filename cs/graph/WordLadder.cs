/*
 * This problem was asked by Facebook.
 *
 * Given a start word, an end word, and a dictionary of valid words, find
 * the shortest transformation sequence from start to end such that only
 * one letter is changed at each step of the sequence, and each transformed
 * word exists in the dictionary. If there is no possible transformation,
 * return null. Each word in the dictionary have the same length as start
 * and end and is lowercase.
 *
 * For example, given start = "dog", end = "cat", and dictionary =
 * {"dot", "dop", "dat", "cat"}, return ["dog", "dot", "dat", "cat"].
 *
 * Given start = "dog", end = "cat", and dictionary = {"dot", "tod", "dat",
 * "dar"}, return null as there is no possible transformation from dog to
 * cat
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_WordLadder;

public static class WordLadder
{
    /// <summary>
    /// Breadth-first search over words, where two words are neighbours if they differ in exactly one letter and
    /// the neighbour is in the dictionary. BFS reaches end along a shortest sequence, and parent links let
    /// us rebuild it. The start word need not be in the dictionary; every later word (including end) must
    /// be.
    ///
    /// Several shortest sequences can exist; one of them is returned. start equals end returns [start].
    /// Returns null if no sequence exists.
    ///
    /// Time Complexity: O(n * L * 26), where n is the number of words and L the word length
    /// Space Complexity: O(n)
    /// </summary>
    public static List<string>? Compute(string start, string end, IEnumerable<string> dictionary)
    {
        var words = new HashSet<string>(dictionary);
        if (start == end)
        {
            return new List<string> { start };
        }
        if (!words.Contains(end))
        {
            return null;
        }

        var parent = new Dictionary<string, string?>();
        parent[start] = null;
        var queue = new Queue<string>();
        queue.Enqueue(start);
        while (queue.Count > 0)
        {
            string word = queue.Dequeue();
            char[] letters = word.ToCharArray();
            for (int i = 0; i < letters.Length; i++)
            {
                char original = letters[i];
                for (char letter = 'a'; letter <= 'z'; letter++)
                {
                    if (letter == original)
                    {
                        continue;
                    }
                    letters[i] = letter;
                    string candidate = new string(letters);
                    if (words.Contains(candidate) && !parent.ContainsKey(candidate))
                    {
                        parent[candidate] = word;
                        if (candidate == end)
                        {
                            var path = new List<string>();
                            for (string? step = candidate; step != null; step = parent[step])
                            {
                                path.Add(step);
                            }
                            path.Reverse();
                            return path;
                        }
                        queue.Enqueue(candidate);
                    }
                }
                letters[i] = original;
            }
        }
        return null;
    }

    internal static bool IsValidLadder(List<string> path, string start, string end, HashSet<string> dictionary)
    {
        if (path[0] != start || path[path.Count - 1] != end)
        {
            return false;
        }
        for (int i = 1; i < path.Count; i++)
        {
            if (!dictionary.Contains(path[i]))
            {
                return false;
            }
        }
        for (int i = 0; i + 1 < path.Count; i++)
        {
            string x = path[i];
            string y = path[i + 1];
            if (x.Length != y.Length)
            {
                return false;
            }
            int differences = 0;
            for (int j = 0; j < x.Length; j++)
            {
                if (x[j] != y[j])
                {
                    differences++;
                }
            }
            if (differences != 1)
            {
                return false;
            }
        }
        return true;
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

    private static bool SameList(List<string> expected, List<string>? actual)
    {
        return actual != null && expected.SequenceEqual(actual);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string>? result = WordLadder.Compute("dog", "cat", new HashSet<string> { "dot", "dop", "dat", "cat" });
        Check(1, SameList(new List<string> { "dog", "dot", "dat", "cat" }, result),
                "prompt example | Expected: [dog, dot, dat, cat], Got: " + Fmt(result));

        result = WordLadder.Compute("dog", "cat", new HashSet<string> { "dot", "tod", "dat", "dar" });
        Check(2, result == null, "no transformation exists | Expected: null, Got: " + Fmt(result));

        var dictionary = new HashSet<string> { "hot", "dot", "dog", "lot", "log", "cog" };
        result = WordLadder.Compute("hit", "cog", dictionary);
        bool ok = result != null && result.Count == 5 && WordLadder.IsValidLadder(result, "hit", "cog", dictionary);
        Check(3, ok, "several shortest ladders exist: any valid 5-word one | Got: " + Fmt(result));

        result = WordLadder.Compute("hit", "cog", new HashSet<string> { "hot", "dot", "dog", "lot", "log" });
        Check(4, result == null, "end word missing from the dictionary | Expected: null, Got: " + Fmt(result));

        result = WordLadder.Compute("same", "same", new HashSet<string>());
        Check(5, SameList(new List<string> { "same" }, result), "start equals end | Expected: [same], Got: " + Fmt(result));

        result = WordLadder.Compute("cat", "cot", new HashSet<string> { "cot" });
        Check(6, SameList(new List<string> { "cat", "cot" }, result), "one step | Expected: [cat, cot], Got: " + Fmt(result));

        // BFS must return the SHORTEST sequence even when a longer one exists.
        dictionary = new HashSet<string> { "bat", "bit", "bot", "cot", "cog", "cut", "cat", "cit" };
        result = WordLadder.Compute("bat", "cat", dictionary);
        Check(7, SameList(new List<string> { "bat", "cat" }, result),
                "shortest wins over a longer path | Expected: [bat, cat], Got: " + Fmt(result));

        result = WordLadder.Compute("abc", "abd", new List<string>());
        Check(8, result == null, "empty dictionary | Expected: null, Got: " + Fmt(result));

        return failures > 0 ? 1 : 0;
    }
}
