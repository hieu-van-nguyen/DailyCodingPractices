/*
 * This problem was asked by Amazon.
 *
 * Given a string, determine whether any permutation of it is a palindrome.
 *
 * For example, carrace should return true, since it can be rearranged to
 * form racecar, which is a palindrome. daily should return false, since
 * there's no rearrangement that can form a palindrome
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_hashing_PalindromePermutation;

public static class PalindromePermutation
{
    /// <summary>
    /// A string can be rearranged into a palindrome exactly when at most one character has an odd count: every
    /// character needs a partner on the other half, except possibly one in the middle (and only when the length
    /// is odd). Characters (Unicode code points) are compared exactly, so 'A' and 'a' differ and spaces count as
    /// characters.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(k), where k is the number of distinct characters
    /// </summary>
    public static bool CanFormPalindrome(string s)
    {
        Dictionary<int, int> counts = new Dictionary<int, int>();
        int index = 0;
        while (index < s.Length)
        {
            int codePoint;
            if (char.IsHighSurrogate(s[index]) && index + 1 < s.Length && char.IsLowSurrogate(s[index + 1]))
            {
                codePoint = char.ConvertToUtf32(s[index], s[index + 1]);
                index += 2;
            }
            else
            {
                codePoint = s[index];
                index += 1;
            }
            counts[codePoint] = counts.GetValueOrDefault(codePoint) + 1;
        }
        int oddCounts = 0;
        foreach (int count in counts.Values)
        {
            if (count % 2 == 1)
            {
                oddCounts++;
            }
        }
        return oddCounts <= 1;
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

    private static string JavaBool(bool value)
    {
        return value ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] inputs = { "carrace", "daily", "", "a", "aa", "ab", "aab", "aabb", "aabbc", "aabbcd", "Aa", "a a", "abcabc", "abcabd" };
        bool[] expecteds = { true, false, true, true, true, false,
            true,       // odd length, one odd count
            true,       // even length, all even counts
            true, false /* two odd counts */, false /* case-sensitive */,
            true,       // the space is a character: a, ' ', a
            true, false /* c and d each appear once */ };
        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            bool result = PalindromePermutation.CanFormPalindrome(inputs[i]);
            Check(number, result == expecteds[i], "s=\"" + inputs[i] + "\" | Expected: " + JavaBool(expecteds[i]) + ", Got: " + JavaBool(result));
        }

        number++;
        string smiley = "\U0001F600";   // one character outside the BMP (two UTF-16 units)
        string grin = "\U0001F601";
        Check(number, PalindromePermutation.CanFormPalindrome(smiley + smiley) && PalindromePermutation.CanFormPalindrome(smiley + "a" + smiley)
                        && !PalindromePermutation.CanFormPalindrome(smiley + grin),
                "characters outside the BMP are counted as single characters, not as UTF-16 halves");

        return failures > 0 ? 1 : 0;
    }
}
