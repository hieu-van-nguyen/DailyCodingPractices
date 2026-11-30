/*
 * This problem was asked by Google.
 *
 * Given a string which we can delete at most k, return whether you can
 * make a palindrome.
 *
 * For example, given 'waterrfetawx' and a k of 2, you could delete f and x
 * to get 'waterretaw'
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_dynamic_programming_PalindromeAfterKDeletions;

public static class PalindromeAfterKDeletions
{
    /// <summary>
    /// The fewest deletions that turn s into a palindrome is
    /// len(s) - LPS(s), where LPS is the length of the longest palindromic
    /// <em>subsequence</em> (keep that subsequence, delete everything else). LPS(s)
    /// equals the longest common subsequence of s and its reverse, computed
    /// here with a single rolling DP row. Characters are compared as UTF-16 units.
    /// <para>Time Complexity: O(n^2)</para>
    /// <para>Space Complexity: O(n)</para>
    /// </summary>
    public static bool CanMakePalindrome(string s, int k)
    {
        int n = s.Length;
        string reversed = ReverseLikeJava(s);

        int[] previous = new int[n + 1];
        for (int i = 1; i <= n; i++)
        {
            int[] current = new int[n + 1];
            for (int j = 1; j <= n; j++)
            {
                if (s[i - 1] == reversed[j - 1])
                {
                    current[j] = previous[j - 1] + 1;
                }
                else
                {
                    current[j] = Math.Max(previous[j], current[j - 1]);
                }
            }
            previous = current;
        }

        int lps = previous[n];
        return n - lps <= k;
    }

    /// <summary>
    /// Mirrors Java's StringBuilder.reverse(): reverses the UTF-16 units, then restores the
    /// order of any surrogate pair so valid pairs stay valid.
    /// </summary>
    private static string ReverseLikeJava(string s)
    {
        char[] chars = s.ToCharArray();
        Array.Reverse(chars);
        for (int i = 0; i + 1 < chars.Length; i++)
        {
            if (char.IsLowSurrogate(chars[i]) && char.IsHighSurrogate(chars[i + 1]))
            {
                char swap = chars[i];
                chars[i] = chars[i + 1];
                chars[i + 1] = swap;
                i++;
            }
        }
        return new string(chars);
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

    /// <summary>Java prints booleans as true/false.</summary>
    private static string JBool(bool value)
    {
        return value ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        (string S, int K, bool Expected)[] testCases =
        {
            ("waterrfetawx", 2, true),
            ("waterrfetawx", 1, false),     // needs both the f and the x removed
            ("abc", 2, true),
            ("abc", 1, false),
            ("", 0, true),
            ("racecar", 0, true),           // already a palindrome
            ("ab", 0, false),
            ("abcdeca", 2, true),           // keep "acdca"
            ("abcdeca", 1, false),
        };

        for (int i = 0; i < testCases.Length; i++)
        {
            string s = testCases[i].S;
            int k = testCases[i].K;
            bool expected = testCases[i].Expected;
            bool result = PalindromeAfterKDeletions.CanMakePalindrome(s, k);
            Check(i + 1, result == expected, $"s='{s}', k={k} | Expected: {JBool(expected)}, Got: {JBool(result)}");
        }

        return failures > 0 ? 1 : 0;
    }
}
