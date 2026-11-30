/*
 * This problem was asked by Facebook.
 *
 * Given a positive integer n, find the smallest number of squared integers
 * which sum to n.
 *
 * For example, given n = 13, return 2 since 13 = 3^2 + 2^2 = 9 + 4.
 *
 * Given n = 27, return 3 since 27 = 3^2 + 3^2 + 3^2 = 9 + 9 + 9.
 *
 * This problem was asked by Uber.
 *
 * Write a program that determines the smallest number of perfect squares that
 * sum up to N.
 *
 * Here are a few examples:
 *
 * Given N = 4, return 1 (4)
 * Given N = 17, return 2 (16 + 1)
 * Given N = 18, return 2 (9 + 9)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_dynamic_programming_MinPerfectSquares;

public static class MinPerfectSquares
{
    /// <summary>Integer square root: the largest r with r * r &lt;= n (n must be non-negative).</summary>
    private static long Isqrt(long n)
    {
        long r = (long)Math.Sqrt((double)n);
        while (r * r > n)
        {
            r--;
        }
        while ((r + 1) * (r + 1) <= n)
        {
            r++;
        }
        return r;
    }

    /// <summary>
    /// best[k] is the fewest perfect squares summing to k:
    /// best[k] = 1 + min(best[k - s*s]) over squares s*s &lt;= k. (Lagrange's
    /// four-square theorem guarantees the answer is never more than 4.)
    ///
    /// Throws ArgumentException for n &lt; 0; n = 0 needs zero squares.
    ///
    /// Time Complexity: O(n * sqrt(n))
    /// Space Complexity: O(n)
    /// </summary>
    public static int MinSquares(int n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }
        int[] best = new int[n + 1];
        for (int k = 1; k <= n; k++)
        {
            int min = int.MaxValue;
            for (int s = 1; s * s <= k; s++)
            {
                min = Math.Min(min, best[k - s * s]);
            }
            best[k] = 1 + min;
        }
        return best[n];
    }

    /// <summary>
    /// Number theory instead of a table (Lagrange's four-square theorem plus
    /// Legendre's three-square theorem), O(sqrt(n)) time and O(1) space:
    /// - 0 if n = 0;
    /// - 1 if n is itself a perfect square;
    /// - 4 if n has the form 4^a * (8b + 7): strip factors of 4, and if the
    ///   remainder is 7 mod 8 it is NOT a sum of three squares, so it needs four;
    /// - 2 if n = x^2 + y^2 for some x (try each x up to sqrt(n));
    /// - otherwise 3.
    /// Throws ArgumentException for n &lt; 0. Works for any non-negative long.
    ///
    /// Time Complexity: O(sqrt(n))
    /// Space Complexity: O(1)
    /// </summary>
    public static int MinSquaresFast(long n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }
        if (n == 0)
        {
            return 0;
        }
        long root = Isqrt(n);
        if (root * root == n)
        {
            return 1;
        }
        long rest = n;
        while (rest % 4 == 0)
        {
            rest /= 4;
        }
        if (rest % 8 == 7)
        {
            return 4;
        }
        for (long x = 1; x <= root; x++)
        {
            long remainder = n - x * x;
            long r = Isqrt(remainder);
            if (r * r == remainder)
            {
                return 2;
            }
        }
        return 3;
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

        int[][] testCases = new int[][]
        {
            new[] { 13, 2 },
            new[] { 27, 3 },
            new[] { 0, 0 },
            new[] { 1, 1 },
            new[] { 2, 2 },         // 1 + 1
            new[] { 4, 1 },         // a perfect square
            new[] { 7, 4 },         // 4 + 1 + 1 + 1 -- needs the full four
            new[] { 12, 3 },        // 4 + 4 + 4
            new[] { 100, 1 },
            new[] { 99, 3 },        // 81 + 9 + 9
            new[] { 6175, 4 },      // of the form 4^a (8b + 7) -> needs four
        };

        int testNumber = 0;
        foreach (int[] tc in testCases)
        {
            testNumber++;
            int result = MinPerfectSquares.MinSquares(tc[0]);
            Check(testNumber, result == tc[1], $"minSquares({tc[0]}) | Expected: {tc[1]}, Got: {result}");
        }

        // Lagrange: nothing needs more than 4.
        testNumber++;
        int worst = 0;
        for (int n = 0; n < 300; n++)
        {
            worst = Math.Max(worst, MinPerfectSquares.MinSquares(n));
        }
        Check(testNumber, worst == 4, $"no n below 300 needs more than 4 squares | Max: {worst}");

        int[][] second = new int[][] { new[] { 4, 1 }, new[] { 17, 2 }, new[] { 18, 2 } };   // the second prompt's examples
        foreach (int[] tc in second)
        {
            testNumber++;
            int result = MinPerfectSquares.MinSquares(tc[0]);
            int fast = MinPerfectSquares.MinSquaresFast(tc[0]);
            Check(testNumber, result == tc[1] && tc[1] == fast, $"second prompt: N = {tc[0]} | Expected: {tc[1]}"
                    + $", Got: {result}, number theory: {fast}");
        }

        testNumber++;
        List<int> bad = new List<int>();
        for (int n = 0; n < 3000; n++)
        {
            if (MinPerfectSquares.MinSquares(n) != MinPerfectSquares.MinSquaresFast(n))
            {
                bad.Add(n);
            }
        }
        string badText = "[" + string.Join(", ", bad.GetRange(0, Math.Min(3, bad.Count))) + "]";
        Check(testNumber, bad.Count == 0, "the O(sqrt n) number-theory version equals the DP for every n below 3000 | Bad: "
                + badText);

        testNumber++;
        long pow4 = 1L << 40;   // 4^20
        int hugeA = MinPerfectSquares.MinSquaresFast(1_000_000_000_000L + 7);
        Check(testNumber, hugeA >= 1 && hugeA <= 4 && MinPerfectSquares.MinSquaresFast(pow4 * 7) == 4
                && MinPerfectSquares.MinSquaresFast(100_000_000_000_000L) == 1,
                "huge n (10^12 + 7, 7 * 4^20, 10^14) need no table");

        testNumber++;
        bool raised = false;
        try
        {
            MinPerfectSquares.MinSquaresFast(-1);
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(testNumber, raised, "n=-1 raises ArgumentException (fast version)");

        testNumber++;
        raised = false;
        try
        {
            MinPerfectSquares.MinSquares(-1);
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(testNumber, raised, "n=-1 raises ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
