/*
 * This problem was asked by Facebook.
 *
 * There is an N by M matrix of zeroes. Given N and M, write a function to
 * count the number of ways of starting at the top-left corner and getting
 * to the bottom-right corner. You can only move right or down.
 *
 * For example, given a 2 by 2 matrix, you should return 2, since there are
 * two ways to get to the bottom-right:
 *
 * Right, then down
 * Down, then right
 * Given a 5 by 5 matrix, there are 70 ways to get to the bottom-right.
 */

#nullable enable

using System;
using System.Globalization;
using System.Numerics;

namespace Dcp_dynamic_programming_UniquePaths;

public static class UniquePaths
{
    private static long AddExact(long a, long b)
    {
        return checked(a + b);
    }

    /// <summary>
    /// The number of ways to reach cell (r, c) is the number of ways to reach the cell above it plus the number of
    /// ways to reach the cell to its left (those are the only two moves that lead here). Row 0 and column 0 can
    /// only be reached one way each (a straight line of rights or downs), seeding the DP.
    ///
    /// Only the previous row is ever needed, so the table collapses to a single rolling row of width m.
    ///
    /// The answer is C(n + m - 2, n - 1); it is a long, and checked addition turns a result beyond the long
    /// range into an <see cref="ArithmeticException"/> (OverflowException) instead of a silent wrap. n and m must
    /// be at least 1 (ArgumentException otherwise; the Python version returns 1 for n = 0 and raises IndexError
    /// for m = 0, neither of which is a meaningful grid).
    ///
    /// The Java method is named uniquePaths; here it is Compute because a member may not share its class's name.
    ///
    /// Time Complexity: O(n * m)
    /// Space Complexity: O(m)
    /// </summary>
    public static long Compute(int n, int m)
    {
        if (n < 1 || m < 1)
        {
            throw new ArgumentException("n and m must be at least 1");
        }
        long[] row = new long[m];
        Array.Fill(row, 1L);
        for (int r = 1; r < n; r++)
        {
            for (int c = 1; c < m; c++)
            {
                row[c] = AddExact(row[c], row[c - 1]);
            }
        }
        return row[m - 1];
    }

    /// <summary>Independent oracle: the closed form C(n + m - 2, n - 1) with exact big integers.</summary>
    public static BigInteger UniquePathsBinomial(int n, int m)
    {
        BigInteger result = BigInteger.One;
        int k = Math.Min(n, m) - 1;
        int top = n + m - 2;
        for (int i = 1; i <= k; i++)
        {
            result = result * new BigInteger(top - k + i) / new BigInteger(i);
        }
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

        int[][] cases =
        {
            new[] { 2, 2, 2 },
            new[] { 5, 5, 70 },
            new[] { 1, 1, 1 },      // single cell, already at destination
            new[] { 1, 5, 1 },      // single row -- only one path (all rights)
            new[] { 5, 1, 1 },      // single column -- only one path (all downs)
            new[] { 3, 7, 28 },     // C(8,2) = 28
        };
        int number = 0;
        foreach (int[] c in cases)
        {
            number++;
            long result = UniquePaths.Compute(c[0], c[1]);
            Check(number, result == c[2], "uniquePaths(" + c[0] + ", " + c[1] + ") | Expected: " + c[2]
                + ", Got: " + result);
        }

        number++;
        int mismatches = 0;
        for (int n = 1; n <= 30; n++)
        {
            for (int m = 1; m <= 30; m++)
            {
                if (new BigInteger(UniquePaths.Compute(n, m)) != UniquePaths.UniquePathsBinomial(n, m))
                {
                    mismatches++;
                }
            }
        }
        Check(number, mismatches == 0, "every n, m in 1..30 matches the closed form C(n + m - 2, n - 1) | Mismatches: "
            + mismatches);

        number++;
        bool overflowDetected;
        try
        {
            UniquePaths.Compute(70, 70);
            overflowDetected = false;
        }
        catch (ArithmeticException)
        {
            overflowDetected = true;
        }
        bool invalidRejected;
        try
        {
            UniquePaths.Compute(0, 3);
            invalidRejected = false;
        }
        catch (ArgumentException)
        {
            invalidRejected = true;
        }
        bool largestFits = UniquePaths.Compute(34, 34) == (long)UniquePaths.UniquePathsBinomial(34, 34);
        Check(number, overflowDetected && invalidRejected && largestFits,
            "a result beyond the long range throws ArithmeticException, C(66, 33) still fits, "
                + "and n < 1 throws IllegalArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
