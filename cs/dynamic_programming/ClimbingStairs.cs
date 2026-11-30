/*
 * This problem was asked by Amazon.
 *
 * There exists a staircase with N steps, and you can climb up either 1 or 2
 * steps at a time. Given N, write a function that returns the number of
 * unique ways you can climb the staircase. The order of the steps matters.
 *
 * For example, if N is 4, then there are 5 unique ways:
 *
 * 1, 1, 1, 1
 * 2, 1, 1
 * 1, 2, 1
 * 1, 1, 2
 * 2, 2
 *
 * What if, instead of being able to climb 1 or 2 steps at a time, you could
 * climb any number from a set of positive integers X? For example, if
 * X = {1, 3, 5}, you could climb 1, 3, or 5 steps at a time.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_dynamic_programming_ClimbingStairs;

public static class ClimbingStairs
{
    /// <summary>Equivalent of Java's Math.addExact(long, long): throws ArithmeticException on overflow.</summary>
    private static long AddExact(long x, long y)
    {
        try
        {
            return checked(x + y);
        }
        catch (OverflowException)
        {
            throw new ArithmeticException("long overflow");
        }
    }

    /// <summary>
    /// Base case: ways(n) = ways(n-1) + ways(n-2), i.e. Fibonacci-shaped. Kept to two rolling variables since only
    /// the last two values matter.
    ///
    /// Results are longs: the answer is Fibonacci(n + 1), which fits for n up to 91; larger n throws
    /// ArithmeticException (via AddExact) instead of silently overflowing. A negative n
    /// returns 0.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static long ClimbStairs(int n)
    {
        if (n < 0)
        {
            return 0;
        }

        long prev = 1;      // ways(0) = 1 (one way: take no steps)
        long curr = 0;      // ways(-1) = 0
        for (int i = 0; i < n; i++)
        {
            long next = AddExact(curr, prev);
            curr = prev;
            prev = next;
        }

        return prev;
    }

    /// <summary>
    /// Generalized follow-up: at each point you may climb any amount in steps (a set of positive
    /// integers). dp[i] = sum(dp[i - s] for s in steps if i - s &gt;= 0), with dp[0] = 1. Duplicates cannot occur
    /// because steps is a set. Counts use long with AddExact, so an overflowing count throws
    /// ArithmeticException. A negative n returns 0.
    ///
    /// Time Complexity: O(n * steps.Count)
    /// Space Complexity: O(n)
    /// </summary>
    public static long ClimbStairsWithSteps(int n, ISet<int> steps)
    {
        if (n < 0)
        {
            return 0;
        }

        long[] dp = new long[n + 1];
        dp[0] = 1;

        for (int i = 1; i <= n; i++)
        {
            long sum = 0;
            foreach (int s in steps)
            {
                if (i - s >= 0)
                {
                    sum = AddExact(sum, dp[i - s]);
                }
            }
            dp[i] = sum;
        }

        return dp[n];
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] testCases =
        {
            new[] { 4, 5 },
            new[] { 1, 1 },
            new[] { 2, 2 },
            new[] { 0, 1 },
            new[] { 5, 8 },
        };
        int number = 0;
        foreach (int[] testCase in testCases)
        {
            number++;
            long result = ClimbingStairs.ClimbStairs(testCase[0]);
            Check(number, result == testCase[1], $"N: {testCase[0]} | Expected: {testCase[1]}, Got: {result}");
        }

        // Follow-up: arbitrary step set X
        int[] followUpN = { 4, 4, 0, 2, 6 };
        HashSet<int>[] followUpSteps =
        {
            new HashSet<int> { 1, 2 },
            new HashSet<int> { 1, 3, 5 },
            new HashSet<int> { 1, 3, 5 },
            new HashSet<int> { 3, 5 },
            new HashSet<int> { 1, 3, 5 },
        };
        long[] followUpExpected =
        {
            5,          // same as the base problem
            3,          // 1+1+1+1, 1+3, 3+1
            1,
            0,          // can't reach 2 with only 3s and 5s
            8,          // f(6)=f(5)+f(3)+f(1)=5+2+1=8
        };
        for (int i = 0; i < followUpN.Length; i++)
        {
            number++;
            HashSet<int> steps = followUpSteps[i];
            long result = ClimbingStairs.ClimbStairsWithSteps(followUpN[i], steps);
            Check(number, result == followUpExpected[i], $"Follow-up {i + 1} | N: {followUpN[i]}, X: {Fmt(steps)}"
                + $" | Expected: {followUpExpected[i]}, Got: {result}");
        }

        return failures > 0 ? 1 : 0;
    }
}
