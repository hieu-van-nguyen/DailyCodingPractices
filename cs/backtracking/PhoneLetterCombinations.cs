/*
 * This problem was asked by Yelp.
 *
 * Given a mapping of digits to letters (as in a phone number), and a digit
 * string, return all possible letters the number could represent. You can
 * assume each valid number in the mapping is a single digit.
 *
 * For example if {"2": ["a", "b", "c"], "3": ["d", "e", "f"], ...} then
 * "23" should return ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"].
 *
 * (Normalized the prompt's mapping to all-string keys -- the original text
 * mixed a string key "2" with an int key 3.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_backtracking_PhoneLetterCombinations;

public static class PhoneLetterCombinations
{
    public static readonly Dictionary<string, List<string>> DEFAULT_MAPPING = new Dictionary<string, List<string>>
    {
        ["2"] = new List<string> { "a", "b", "c" },
        ["3"] = new List<string> { "d", "e", "f" },
        ["4"] = new List<string> { "g", "h", "i" },
        ["5"] = new List<string> { "j", "k", "l" },
        ["6"] = new List<string> { "m", "n", "o" },
        ["7"] = new List<string> { "p", "q", "r", "s" },
        ["8"] = new List<string> { "t", "u", "v" },
        ["9"] = new List<string> { "w", "x", "y", "z" },
    };

    /// <summary>Same as the two-argument overload using DEFAULT_MAPPING.</summary>
    public static List<string> LetterCombinations(string digits)
    {
        return LetterCombinations(digits, null);
    }

    /// <summary>
    /// Backtracking: build up one combination at a time, choosing each possible letter for the current digit
    /// before recursing into the rest of the digit string. The order digits/letters are explored in directly
    /// produces the combinations in lexicographic order. A null mapping means DEFAULT_MAPPING;
    /// an empty digit string returns an empty list; a digit missing from the mapping has no letters, so the
    /// result is empty.
    ///
    /// Time Complexity: O(4^n), where n is the number of digits (4 is the max letters mapped to any one digit)
    /// Space Complexity: O(n) recursion depth, plus O(4^n) for the output
    /// </summary>
    public static List<string> LetterCombinations(string digits, IReadOnlyDictionary<string, List<string>>? mapping)
    {
        IReadOnlyDictionary<string, List<string>> map = mapping ?? DEFAULT_MAPPING;
        List<string> result = new List<string>();
        if (digits.Length == 0)
        {
            return result;
        }
        Backtrack(digits, 0, new StringBuilder(), map, result);
        return result;
    }

    private static void Backtrack(string digits, int index, StringBuilder current,
        IReadOnlyDictionary<string, List<string>> mapping, List<string> result)
    {
        if (index == digits.Length)
        {
            result.Add(current.ToString());
            return;
        }
        if (!mapping.TryGetValue(digits[index].ToString(), out List<string>? letters))
        {
            letters = new List<string>();
        }
        foreach (string letter in letters)
        {
            int length = current.Length;
            current.Append(letter);
            Backtrack(digits, index + 1, current, mapping, result);
            current.Length = length;
        }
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

    private static string Fmt(IEnumerable<string> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] inputs = new string[] { "23", "", "2", "7" };
        List<List<string>> expected = new List<List<string>>
        {
            new List<string> { "ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf" },
            new List<string>(),
            new List<string> { "a", "b", "c" },
            new List<string> { "p", "q", "r", "s" }
        };
        for (int i = 0; i < inputs.Length; i++)
        {
            List<string> result = PhoneLetterCombinations.LetterCombinations(inputs[i]);
            Check(i + 1, result.SequenceEqual(expected[i]),
                "digits='" + inputs[i] + "' | Expected: " + Fmt(expected[i]) + ", Got: " + Fmt(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
