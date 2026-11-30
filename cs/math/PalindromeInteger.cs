/*
 * This problem was asked by Palantir.
 *
 * Write a program that checks whether an integer is a palindrome. For
 * example, 121 is a palindrome, as well as 888. 678 is not a palindrome. Do
 * not convert the integer into a string.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_math_PalindromeInteger;

public static class PalindromeInteger
{
    /// <summary>
    /// Reverse only the second half of the digits and compare it with the first half. Repeatedly move the last
    /// digit of n onto <c>reversedHalf</c> until reversedHalf &gt;= n, which happens after half the digits have
    /// moved; an odd digit count leaves the middle digit in reversedHalf, so drop it with / 10 before comparing.
    /// Reversing just half also means there is no overflow risk with fixed-width integers (this holds for every
    /// long, including long.MaxValue).
    ///
    /// Negative numbers are not palindromes (the minus sign has no mirror). A number ending in 0 can't be one
    /// either, unless it is 0 itself.
    ///
    /// Time Complexity: O(log10 n)
    /// Space Complexity: O(1)
    /// </summary>
    public static bool IsPalindromeNumber(long n)
    {
        if (n < 0 || (n % 10 == 0 && n != 0))
        {
            return false;
        }

        long reversedHalf = 0;
        while (n > reversedHalf)
        {
            reversedHalf = reversedHalf * 10 + n % 10;
            n /= 10;
        }
        return n == reversedHalf || n == reversedHalf / 10;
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

    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    /// <summary>The prompt forbids converting to a string in the solution; a string oracle is fine in a test.</summary>
    private static bool PalindromeByString(long n)
    {
        string s = n.ToString(CultureInfo.InvariantCulture);
        char[] chars = s.ToCharArray();
        Array.Reverse(chars);
        return n >= 0 && string.Equals(s, new string(chars), StringComparison.Ordinal);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[] inputs = new long[] { 121, 888, 678, 0, 7, 10, 100, 11, 12, 1221, 12321, 123321, -121, 1000021,
            2147447412L,                // larger than a 32-bit-safe full reversal
            1000000000000000001L };
        bool[] expected = new bool[] { true, true, false, true, true, false, false, true, false, true, true, true, false, false,
            true, true };
        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            bool result = PalindromeInteger.IsPalindromeNumber(inputs[i]);
            Check(number, result == expected[i], "n=" + inputs[i] + " | Expected: " + B(expected[i]) + ", Got: " + B(result));
        }

        number++;
        List<long> bad = new List<long>();
        for (long n = -50; n < 20000; n++)
        {
            if (PalindromeInteger.IsPalindromeNumber(n) != PalindromeByString(n))
            {
                bad.Add(n);
            }
        }
        Check(number, bad.Count == 0, "every integer from -50 to 19999 matches a string-based oracle | Bad: "
                + Fmt(bad.GetRange(0, Math.Min(5, bad.Count))));

        // Fixed-width extremes must neither overflow nor misreport.
        number++;
        Check(number, !PalindromeInteger.IsPalindromeNumber(long.MaxValue) && !PalindromeInteger.IsPalindromeNumber(long.MinValue)
                && PalindromeInteger.IsPalindromeNumber(9_000_000_000_000_000_009L) && PalindromeInteger.IsPalindromeNumber(9_223_372_036_302_763_229L) == PalindromeByString(9_223_372_036_302_763_229L),
                "extreme long values (Long.MAX_VALUE, Long.MIN_VALUE, 19-digit palindrome) are handled without overflow");

        return failures > 0 ? 1 : 0;
    }
}
