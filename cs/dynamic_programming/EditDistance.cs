/*
 * This problem was asked by Google.
 *
 * The edit distance between two strings refers to the minimum number of
 * character insertions, deletions, and substitutions required to change one
 * string to the other. For example, the edit distance between "kitten" and
 * "sitting" is three: substitute the "k" for "s", substitute the "e" for
 * "i", and append a "g".
 *
 * Given two strings, compute the edit distance between them.
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_dynamic_programming_EditDistance;

public static class EditDistance
{
    /// <summary>
    /// Bottom-up DP where dp[i][j] is the edit distance between a[:i] and b[:j]. Matching characters cost nothing
    /// (diagonal carry-over); otherwise the cheapest of substitute/delete/insert plus one. Only two rows are kept
    /// at a time since each row only depends on the row above it. Strings are compared char by char (UTF-16 code
    /// units).
    ///
    /// Time Complexity: O(len(a) * len(b))
    /// Space Complexity: O(len(b))
    /// </summary>
    public static int Compute(string a, string b)
    {
        if (string.Equals(a, b, StringComparison.Ordinal))
        {
            return 0;
        }

        int[] prev = new int[b.Length + 1];
        for (int j = 0; j <= b.Length; j++)
        {
            prev[j] = j;
        }

        for (int i = 1; i <= a.Length; i++)
        {
            int[] curr = new int[b.Length + 1];
            curr[0] = i;
            for (int j = 1; j <= b.Length; j++)
            {
                if (a[i - 1] == b[j - 1])
                {
                    curr[j] = prev[j - 1];
                }
                else
                {
                    curr[j] = 1 + Math.Min(prev[j - 1], Math.Min(prev[j], curr[j - 1]));
                }
            }
            prev = curr;
        }

        return prev[b.Length];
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

        string[][] pairs =
        {
            new[] { "kitten", "sitting" },
            new[] { "", "" },
            new[] { "", "abc" },
            new[] { "abc", "" },
            new[] { "abc", "abc" },
            new[] { "horse", "ros" },
            new[] { "intention", "execution" },
        };
        int[] expected = { 3, 0, 3, 3, 0, 3, 5 };
        for (int i = 0; i < pairs.Length; i++)
        {
            int result = EditDistance.Compute(pairs[i][0], pairs[i][1]);
            Check(i + 1, result == expected[i], $"a='{pairs[i][0]}', b='{pairs[i][1]}' | Expected: "
                + $"{expected[i]}, Got: {result}");
        }

        int number = pairs.Length + 1;
        Check(number, EditDistance.Compute("sunday", "saturday") == EditDistance.Compute("saturday", "sunday")
                && EditDistance.Compute("sunday", "saturday") == 3,
            "the distance is symmetric (sunday <-> saturday = 3)");

        return failures > 0 ? 1 : 0;
    }
}
