/*
 * This problem was asked by Facebook.
 *
 * Implement regular expression matching with the following special
 * characters:
 *
 * - `.` (period) which matches any single character
 * - `*` (asterisk) which matches zero or more of the preceding element
 *
 * That is, implement a function that takes in a string and a valid regular
 * expression and returns whether or not the string matches the regular
 * expression.
 *
 * For example, given the regular expression "ra." and the string "ray",
 * your function should return true. The same regular expression on the
 * string "raymond" should return false.
 *
 * Given the regular expression ".*at" and the string "chat", your function
 * should return true. The same regular expression on the string "chats"
 * should return false.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Dcp_dynamic_programming_RegexMatching;

public static class RegexMatching
{
    /// <summary>
    /// Recursive matcher with memoization on (textIndex, patternIndex), matching the whole-string semantics of
    /// Java's <c>Pattern.matches</c> (the whole string must be consumed, for patterns using only literals,
    /// '.' and '*') without using the regex library. At each pair of indices: if the next pattern token is
    /// followed by '*', we either skip it entirely (zero occurrences) or, if the current text character matches,
    /// consume one character of text and stay on the same pattern token (one-or-more occurrences). Otherwise we
    /// require a direct match and advance both indices by one.
    ///
    /// Recursion depth is at most about text.Length + pattern.Length.
    ///
    /// Time Complexity: O(len(text) * len(pattern)) thanks to memoization.
    /// Space Complexity: O(len(text) * len(pattern)) for the memo.
    /// </summary>
    public static bool IsMatch(string text, string pattern)
    {
        bool?[][] memo = new bool?[text.Length + 1][];
        for (int row = 0; row < memo.Length; row++)
        {
            memo[row] = new bool?[pattern.Length + 1];
        }
        return Match(text, pattern, 0, 0, memo);
    }

    private static bool MatchesChar(string text, string pattern, int i, int j)
    {
        return i < text.Length && (pattern[j] == text[i] || pattern[j] == '.');
    }

    private static bool Match(string text, string pattern, int i, int j, bool?[][] memo)
    {
        bool? cached = memo[i][j];
        if (cached.HasValue)
        {
            return cached.Value;
        }
        bool result;
        if (j == pattern.Length)
        {
            result = i == text.Length;
        }
        else if (j + 1 < pattern.Length && pattern[j + 1] == '*')
        {
            result = Match(text, pattern, i, j + 2, memo)
                || (MatchesChar(text, pattern, i, j) && Match(text, pattern, i + 1, j, memo));
        }
        else
        {
            result = MatchesChar(text, pattern, i, j) && Match(text, pattern, i + 1, j + 1, memo);
        }
        memo[i][j] = result;
        return result;
    }
}

/// <summary>Exact port of java.util.Random's 48-bit LCG (only the pieces the tests need).</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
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
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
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

    // Java prints booleans as true/false.
    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] texts = { "ray", "raymond", "chat", "chats", "", "", "aaa", "aab", "mississippi", "ab" };
        string[] patterns = { "ra.", "ra.", ".*at", ".*at", "", "a*", "a*", "c*a*b", "mis*is*p*.", ".*" };
        bool[] expected = { true, false, true, false, true, true, true, true, false, true };
        int number = 0;
        for (int i = 0; i < texts.Length; i++)
        {
            number++;
            bool result = RegexMatching.IsMatch(texts[i], patterns[i]);
            Check(number, result == expected[i], "text=\"" + texts[i] + "\", pattern=\"" + patterns[i]
                + "\" | Expected: " + B(expected[i]) + ", Got: " + B(result));
        }

        // Extra: independent oracle, a library full match on random valid patterns (literals, '.', 'x*').
        number++;
        JavaRandom rng = new JavaRandom(77);
        char[] tokens = { 'a', 'b', 'c', '.' };
        int bad = 0;
        int matched = 0;
        string? firstBad = null;
        for (int round = 0; round < 3000; round++)
        {
            StringBuilder pattern = new StringBuilder();
            int tokenCount = rng.NextInt(6);
            for (int t = 0; t < tokenCount; t++)
            {
                pattern.Append(tokens[rng.NextInt(tokens.Length)]);
                if (rng.NextInt(3) == 0)
                {
                    pattern.Append('*');
                }
            }
            StringBuilder text = new StringBuilder();
            int length = rng.NextInt(8);
            for (int t = 0; t < length; t++)
            {
                text.Append((char)('a' + rng.NextInt(3)));
            }
            bool mine = RegexMatching.IsMatch(text.ToString(), pattern.ToString());
            // Pattern.matches(regex, input) == anchored full match
            bool oracle = Regex.IsMatch(text.ToString(), "\\A(?:" + pattern.ToString() + ")\\z", RegexOptions.CultureInvariant);
            if (oracle)
            {
                matched++;
            }
            if (mine != oracle)
            {
                bad++;
                if (firstBad == null)
                {
                    firstBad = "text=" + text + ", pattern=" + pattern;
                }
            }
        }
        Check(number, bad == 0 && matched > 300, "3000 seeded random texts/patterns match java.util.regex full "
            + "matching (" + matched + " matches) | Bad: " + bad + (firstBad == null ? "" : " e.g. " + firstBad));

        // Extra: the memo keeps pathological patterns polynomial.
        number++;
        string longText = new string('a', 1500);
        bool noMatch = RegexMatching.IsMatch(longText, "a*a*a*a*a*a*a*b");
        bool yesMatch = RegexMatching.IsMatch(longText + "b", "a*a*a*a*a*a*a*b");
        Check(number, !noMatch && yesMatch, "1500 characters against a*a*a*a*a*a*a*b stays fast (memoized)");

        return failures > 0 ? 1 : 0;
    }
}
