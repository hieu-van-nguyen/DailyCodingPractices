/*
 * This problem was asked by Microsoft.
 *
 * Given a dictionary of words and a string made up of those words (no
 * spaces), return the original sentence in a list. If there is more than
 * one possible reconstruction, return any of them. If there is no possible
 * reconstruction, then return null.
 *
 * For example, given the set of words 'quick', 'brown', 'the', 'fox', and
 * the string "thequickbrownfox", you should return
 * ['the', 'quick', 'brown', 'fox'].
 *
 * Given the set of words 'bed', 'bath', 'bedbath', 'and', 'beyond', and the
 * string "bedbathandbeyond", return either
 * ['bed', 'bath', 'and', 'beyond'] or ['bedbath', 'and', 'beyond'].
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_WordBreak;

public static class WordBreak
{
    /// <summary>
    /// Top-down search with memoization keyed on the starting index. At each index, try every prefix of the
    /// remaining suffix that is a dictionary word; if the rest of the string can also be broken up, we have a
    /// reconstruction. Failed indices are memoized as null so we never re-explore a dead suffix.
    ///
    /// Returns the list of words, an empty list for the empty string, or null when no reconstruction exists.
    /// (Java's wordBreak is named Compute here: a member may not share its enclosing type's name.)
    ///
    /// Time Complexity: O(n^2) states (start index) times O(n) work per state to slice/check prefixes -> O(n^3)
    /// worst case.
    /// Space Complexity: O(n) for the memo and recursion stack.
    /// </summary>
    public static List<string>? Compute(string s, ISet<string> words)
    {
        return Helper(s, words, 0, new Dictionary<int, List<string>?>());
    }

    private static List<string>? Helper(string s, ISet<string> words, int start, Dictionary<int, List<string>?> memo)
    {
        if (start == s.Length)
        {
            return new List<string>();
        }
        if (memo.TryGetValue(start, out List<string>? cached))
        {
            return cached;
        }

        List<string>? result = null;
        for (int end = start + 1; end <= s.Length; end++)
        {
            string word = s.Substring(start, end - start);
            if (words.Contains(word))
            {
                List<string>? rest = Helper(s, words, end, memo);
                if (rest != null)
                {
                    result = new List<string>();
                    result.Add(word);
                    result.AddRange(rest);
                    break;
                }
            }
        }

        memo[start] = result;
        return result;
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

    private static string Fmt(List<string>? items)
    {
        return items == null ? "null" : "[" + string.Join(", ", items) + "]";
    }

    private static bool SameWords(List<string>? actual, params string[] expected)
    {
        return actual != null && actual.SequenceEqual(expected);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        HashSet<string> words1 = new HashSet<string> { "quick", "brown", "the", "fox" };
        HashSet<string> words2 = new HashSet<string> { "bed", "bath", "bedbath", "and", "beyond" };
        HashSet<string> words3 = new HashSet<string> { "a", "aa" };

        List<string>? result = WordBreak.Compute("thequickbrownfox", words1);
        Check(1, SameWords(result, "the", "quick", "brown", "fox"),
            $"Input: \"thequickbrownfox\" | Expected: [the, quick, brown, fox], Got: {Fmt(result)}");

        // Two valid answers, so either is accepted.
        result = WordBreak.Compute("bedbathandbeyond", words2);
        bool ok = SameWords(result, "bed", "bath", "and", "beyond") || SameWords(result, "bedbath", "and", "beyond");
        Check(2, ok, $"Input: \"bedbathandbeyond\" | Got: {Fmt(result)}");

        result = WordBreak.Compute("aaab", words3);
        Check(3, result == null, $"Input: \"aaab\" (no valid reconstruction) | Expected: null, Got: {Fmt(result)}");

        result = WordBreak.Compute("", words1);
        Check(4, result != null && result.Count == 0,
            $"Input: \"\" (empty string reconstructs to no words) | Expected: [], Got: {Fmt(result)}");

        return failures > 0 ? 1 : 0;
    }
}
