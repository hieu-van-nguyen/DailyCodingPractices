/*
 * This problem was asked by Quora.
 *
 * Given a string, find the palindrome that can be made by inserting the
 * fewest number of characters as possible anywhere in the word. If there is
 * more than one palindrome of minimum length that can be made, return the
 * lexicographically earliest one (the first one alphabetically).
 *
 * For example, given the string "race", you should return "ecarace", since
 * we can add three letters to it (which is the smallest amount to make a
 * palindrome). There are seven other palindromes that can be made from
 * "race" by adding three letters, but "ecarace" comes first alphabetically.
 *
 * As another example, given the string "google", you should return
 * "elgoogle".
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_dynamic_programming_PalindromeByInsertion;

public static class PalindromeByInsertion
{
    /// <summary>
    /// Recursive, memoized construction over the range [i, j] of the
    /// original string. When s[i] == s[j], they can anchor the outer pair of
    /// the palindrome directly, so recurse on the inner range. Otherwise one
    /// character must be inserted: either mirror s[i] onto the far end
    /// (solve the rest as s[i+1..j], then wrap in s[i] on both sides) or
    /// mirror s[j] onto the near end (solve s[i..j-1], wrap in s[j]). Both
    /// candidates keep every original character in its original order --
    /// only a single new character is added at this level. Whichever
    /// candidate is shorter wins; ties are broken lexicographically.
    /// <para>Time Complexity: O(n^2) states, each doing O(n) string concatenation
    /// -&gt; O(n^3) worst case.</para>
    /// <para>Space Complexity: O(n^2) for the memo (plus O(n) strings per entry).</para>
    /// </summary>
    public static string ShortestPalindrome(string s)
    {
        if (s.Length == 0)
        {
            return "";
        }
        return Build(s, 0, s.Length - 1, new Dictionary<long, string>());
    }

    private static string Build(string s, int i, int j, Dictionary<long, string> memo)
    {
        if (i > j)
        {
            return "";
        }
        if (i == j)
        {
            return s[i].ToString();
        }
        long key = (long)i * s.Length + j;
        if (memo.TryGetValue(key, out string? cached))
        {
            return cached;
        }

        string result;
        if (s[i] == s[j])
        {
            result = s[i].ToString() + Build(s, i + 1, j - 1, memo) + s[j].ToString();
        }
        else
        {
            string insertAfter = s[i].ToString() + Build(s, i + 1, j, memo) + s[i].ToString();
            string insertBefore = s[j].ToString() + Build(s, i, j - 1, memo) + s[j].ToString();
            if (insertAfter.Length < insertBefore.Length)
            {
                result = insertAfter;
            }
            else if (insertBefore.Length < insertAfter.Length)
            {
                result = insertBefore;
            }
            else
            {
                result = string.CompareOrdinal(insertAfter, insertBefore) <= 0 ? insertAfter : insertBefore;
            }
        }

        memo[key] = result;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[][] testCases =
        {
            new[] { "race", "ecarace" },
            new[] { "google", "elgoogle" },
            new[] { "", "" },
            new[] { "a", "a" },
            new[] { "aa", "aa" },
            new[] { "ab", "aba" },
        };

        for (int i = 0; i < testCases.Length; i++)
        {
            string result = PalindromeByInsertion.ShortestPalindrome(testCases[i][0]);
            Check(i + 1, result == testCases[i][1], $"Input: '{testCases[i][0]}' | Expected: '{testCases[i][1]}', Got: '{result}'");
        }

        return failures > 0 ? 1 : 0;
    }
}
