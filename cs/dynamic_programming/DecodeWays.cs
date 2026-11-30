/*
 * This problem was asked by Facebook.
 *
 * Given the mapping a = 1, b = 2, ... z = 26, and an encoded message, count
 * the number of ways it can be decoded.
 *
 * For example, the message '111' would give 3, since it could be decoded as
 * 'aaa', 'ka', and 'ak'.
 *
 * You can assume that the messages are decodable. For example, '001' is not
 * allowed.
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_dynamic_programming_DecodeWays;

public static class DecodeWays
{
    /// <summary>
    /// Bottom-up DP where dp[i] is the number of ways to decode message[:i]. At each position, a single digit
    /// contributes dp[i-1] ways if it is nonzero (a lone '0' can't stand alone), and the last two digits
    /// contribute dp[i-2] ways if they form a valid 10-26 pair.
    ///
    /// A null or empty message gives 0. The result is a long (it grows like a Fibonacci number, so it is exact
    /// for messages of up to about 90 digits).
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1) (two rolling variables instead of a full dp array)
    /// </summary>
    public static long Compute(string? message)
    {
        if (message == null || message.Length == 0)
        {
            return 0;
        }

        int n = message.Length;
        // dp[i-2], dp[i-1] rolled into twoBack / oneBack
        long twoBack = 1;                                   // dp[0]: empty prefix, one way
        long oneBack = message[0] != '0' ? 1 : 0;           // dp[1]

        for (int i = 2; i <= n; i++)
        {
            long ways = 0;
            char oneDigit = message[i - 1];
            string twoDigit = message.Substring(i - 2, 2);

            if (oneDigit != '0')
            {
                ways += oneBack;
            }

            if (string.CompareOrdinal(twoDigit, "10") >= 0 && string.CompareOrdinal(twoDigit, "26") <= 0)
            {
                ways += twoBack;
            }

            twoBack = oneBack;
            oneBack = ways;
        }

        return oneBack;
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

        // The problem guarantees inputs are always decodable (e.g. '001' is
        // disallowed), so every case below is a well-formed encoded message.
        string[] messages = { "111", "12", "226", "10", "27", "1", "" };
        long[] expected = { 3, 2, 3, 1, 1, 1, 0 };
        for (int i = 0; i < messages.Length; i++)
        {
            long result = DecodeWays.Compute(messages[i]);
            Check(i + 1, result == expected[i],
                $"Input: '{messages[i]}' | Expected: {expected[i]}, Got: {result}");
        }

        Check(messages.Length + 1, DecodeWays.Compute(null) == 0, "null message is treated like the empty message | Expected: 0");

        return failures > 0 ? 1 : 0;
    }
}
