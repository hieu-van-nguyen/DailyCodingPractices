/*
 * This problem was asked by Google.
 *
 * Given a string, return the first recurring character in it, or null if
 * there is no recurring character.
 *
 * For example, given the string "acbbac", return "b". Given the string
 * "abcdef", return null
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_hashing_FirstRecurringChar;

public static class FirstRecurringChar
{
    /// <summary>
    /// "First recurring" means the character whose second occurrence comes earliest in the string, so
    /// "acbbac" gives "b" (its repeat at index 3 comes before the repeats of 'a' and 'c' at indices 4 and 5), even
    /// though 'a' appeared first overall. Scan left to right with a set of characters seen so far and return the
    /// first one already in it.
    ///
    /// Characters are Unicode code points (not UTF-16 units), so an emoji counts as one character. The result is
    /// a one-character string, or null if there is no recurring character.
    ///
    /// (Java method firstRecurringChar is named Compute here: a member may not share its class's name.)
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(k), where k is the number of distinct characters
    /// </summary>
    public static string? Compute(string s)
    {
        HashSet<int> seen = new HashSet<int>();
        for (int i = 0; i < s.Length; )
        {
            int codePoint = CodePointAt(s, i);
            if (!seen.Add(codePoint))
            {
                return ToText(codePoint);
            }
            i += codePoint >= 0x10000 ? 2 : 1;
        }
        return null;
    }

    /// <summary>Like Java's String.codePointAt: a lone surrogate is returned as itself.</summary>
    private static int CodePointAt(string s, int index)
    {
        char high = s[index];
        if (char.IsHighSurrogate(high) && index + 1 < s.Length && char.IsLowSurrogate(s[index + 1]))
        {
            return char.ConvertToUtf32(high, s[index + 1]);
        }
        return high;
    }

    /// <summary>Like Java's new String(Character.toChars(cp)).</summary>
    private static string ToText(int codePoint)
    {
        if (codePoint >= 0x10000)
        {
            return char.ConvertFromUtf32(codePoint);
        }
        return ((char)codePoint).ToString();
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

    private static string Show(string? text)
    {
        return text ?? "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        (string, string?)[] testCases =
        {
            ("acbbac", "b"),
            ("abcdef", null),
            ("", null),
            ("a", null),
            ("aa", "a"),
            ("abcba", "b"),            // 'b' repeats (idx 3) before 'a' does (idx 4)
            ("abab", "a"),             // 'a' repeats at idx 2, 'b' at idx 3
            ("Aa", null),              // case-sensitive
            ("1231", "1"),
            ("  ", " "),               // whitespace counts as a character
            ("\uD83D\uDE00\uD83D\uDE01", null),   // two different emoji share a high surrogate: no repeat
            ("\uD83D\uDE00x\uD83D\uDE00", "\uD83D\uDE00"),   // the same emoji twice
        };

        for (int i = 0; i < testCases.Length; i++)
        {
            string s = testCases[i].Item1;
            string? expected = testCases[i].Item2;
            string? result = FirstRecurringChar.Compute(s);
            bool ok = expected == null ? result == null : string.Equals(expected, result, StringComparison.Ordinal);
            Check(i + 1, ok, "s=\"" + s + "\" | Expected: " + Show(expected) + ", Got: " + Show(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
