/*
 * This problem was asked by Microsoft.
 *
 * A number is considered perfect if its digits sum up to exactly 10.
 *
 * Given a positive integer n, return the n-th perfect number.
 *
 * For example, given 1, you should return 19. Given 2, you should return
 * 28.
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_math_NthPerfectNumber;

public static class NthPerfectNumber
{
    /// <summary>Sum of the decimal digits of a non-negative number (0 for 0 or any non-positive input).</summary>
    public static long DigitSum(long num)
    {
        long total = 0;
        while (num > 0)
        {
            total += num % 10;
            num /= 10;
        }
        return total;
    }

    /// <summary>
    /// Brute force: walk positive integers in order, keep a running count of how many have had a digit sum of
    /// exactly 10, and stop on the n-th one. Perfect numbers (by this digit-sum-10 definition) are dense enough
    /// among the integers that this converges quickly for any reasonably sized n. (For n below 1 the loop never
    /// runs and 0 is returned, as in the Python version.)
    ///
    /// Java's nthPerfectNumber is named Compute here (a C# member may not share its enclosing type's name).
    ///
    /// Time Complexity: O(k), where k is the value of the n-th perfect number found (each candidate costs
    /// O(log k) to sum its digits)
    /// Space Complexity: O(1)
    /// </summary>
    public static long Compute(long n)
    {
        long count = 0;
        long candidate = 0;
        while (count < n)
        {
            candidate++;
            if (DigitSum(candidate) == 10)
            {
                count++;
            }
        }
        return candidate;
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

        long[][] testCases = new long[][]
        {
            new long[] { 1, 19 },
            new long[] { 2, 28 },
            new long[] { 3, 37 },
            new long[] { 10, 109 },
        };

        for (int i = 0; i < testCases.Length; i++)
        {
            long result = NthPerfectNumber.Compute(testCases[i][0]);
            Check(i + 1, result == testCases[i][1], "nthPerfectNumber(" + testCases[i][0] + ") | Expected: "
                    + testCases[i][1] + ", Got: " + result);
        }

        return failures > 0 ? 1 : 0;
    }
}
