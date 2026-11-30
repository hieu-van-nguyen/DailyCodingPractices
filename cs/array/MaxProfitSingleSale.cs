/*
 * This problem was asked by Facebook.
 *
 * Given a array of numbers representing the stock prices of a company in
 * chronological order, write a function that calculates the maximum profit
 * you could have made from buying and selling that stock once. You must
 * buy before you can sell it.
 *
 * For example, given [9, 11, 8, 5, 7, 10], you should return 5, since you
 * could buy the stock at 5 dollars and sell it at 10 dollars.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_MaxProfitSingleSale;

public static class MaxProfitSingleSale
{
    /// <summary>
    /// Single pass tracking the lowest price seen so far; at each day, the best possible profit from selling today
    /// is today's price minus that running minimum. No future information is needed to know the best buy point up
    /// to any given day. An empty array (or one that never rises) gives 0, meaning no trade. The profit is a
    /// long so that differences of extreme int prices cannot overflow.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static long MaxProfit(int[] prices)
    {
        if (prices.Length == 0)
        {
            return 0;
        }

        int minPriceSoFar = prices[0];
        long bestProfit = 0;

        for (int i = 1; i < prices.Length; i++)
        {
            bestProfit = Math.Max(bestProfit, (long)prices[i] - minPriceSoFar);
            minPriceSoFar = Math.Min(minPriceSoFar, prices[i]);
        }

        return bestProfit;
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 9, 11, 8, 5, 7, 10 },
            new int[0],
            new int[] { 5 },
            new int[] { 7, 6, 5, 4, 3 },    // strictly decreasing, never profitable
            new int[] { 1, 2, 3, 4, 5 },    // strictly increasing, buy first sell last
            new int[] { 3, 3, 3 },          // no movement
        };
        long[] expected = { 5, 0, 0, 0, 4, 0 };

        for (int i = 0; i < inputs.Length; i++)
        {
            long result = MaxProfitSingleSale.MaxProfit(inputs[i]);
            Check(i + 1, result == expected[i],
                $"Input: {Fmt(inputs[i])} | Expected: {expected[i]}, Got: {result}");
        }

        return failures > 0 ? 1 : 0;
    }
}
