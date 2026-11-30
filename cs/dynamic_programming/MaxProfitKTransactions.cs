/*
 * This problem was asked by Facebook.
 *
 * Given an array of numbers representing the stock prices of a company in
 * chronological order and an integer k, return the maximum profit you can
 * make from k buys and sells. You must buy the stock before you can sell
 * it, and you must sell the stock before you can buy it again.
 *
 * For example, given k = 2 and the array [5, 2, 4, 0, 1], you should
 * return 3
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_MaxProfitKTransactions;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 11L) & Mask;
        return unchecked((int)(seed >>> (48 - bits)));
    }

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            r = unchecked((int)((bound * (long)r) >> 31));
        }
        else
        {
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }
}

public static class MaxProfitKTransactions
{
    private const long NegInf = long.MinValue / 2;

    /// <summary>
    /// "At most k" transactions (fewer is allowed when extra trades would only lose money). Track, for each
    /// transaction count t, the best cash balance while holding the t-th purchase (buy[t]) and the best
    /// balance after completing t sales (sell[t]), updating both on every price in order.
    ///
    /// Shortcut: with k &gt;= n / 2 (integer division) the limit can't bind (a profitable trade needs at least two
    /// days), so the answer is simply the sum of every day-over-day price increase. Balances are kept in longs.
    ///
    /// Time Complexity: O(n * k), or O(n) when k &gt;= n / 2
    /// Space Complexity: O(k)
    /// </summary>
    public static long MaxProfit(int k, int[] prices)
    {
        int n = prices.Length;
        if (k <= 0 || n < 2)
        {
            return 0;
        }

        if (k >= n / 2)
        {
            long total = 0;
            for (int i = 1; i < n; i++)
            {
                total += Math.Max(0L, (long)prices[i] - prices[i - 1]);
            }
            return total;
        }

        long[] buy = new long[k + 1];
        Array.Fill(buy, NegInf);
        long[] sell = new long[k + 1];
        foreach (int price in prices)
        {
            for (int t = 1; t <= k; t++)
            {
                buy[t] = Math.Max(buy[t], sell[t - 1] - price);
                sell[t] = Math.Max(sell[t], buy[t] + price);
            }
        }
        return sell[k];
    }

    /// <summary>Independent exhaustive search, used only to cross-check small inputs.</summary>
    internal static long BruteForce(int k, int[] prices)
    {
        return BestFrom(prices, 0, false, k);
    }

    private static long BestFrom(int[] prices, int day, bool holding, int left)
    {
        if (day == prices.Length)
        {
            return 0;
        }
        long result = BestFrom(prices, day + 1, holding, left);                                    // do nothing today
        if (holding)
        {
            result = Math.Max(result, prices[day] + BestFrom(prices, day + 1, false, left));       // sell
        }
        else if (left > 0)
        {
            result = Math.Max(result, -prices[day] + BestFrom(prices, day + 1, true, left - 1));   // buy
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

    private static string Fmt(int[] items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] ks = { 2, 1, 0, 3, 100, 2, 2, 2, 3, 2 };
        int[][] pricesList = new int[][]
        {
            new[] { 5, 2, 4, 0, 1 },
            new[] { 5, 2, 4, 0, 1 },
            new[] { 1, 2, 3 },
            new int[0],
            new[] { 5, 2, 4, 0, 1 },         // k far above what's useful
            new[] { 1, 2, 3, 4, 5 },         // one long climb beats splitting it
            new[] { 5, 4, 3, 2, 1 },         // always falling -> never trade
            new[] { 3, 2, 6, 5, 0, 3 },
            new[] { 1, 5, 2, 8, 3, 9 },      // k >= n / 2: sum of every uptick
            new[] { 1, 5, 2, 8, 3, 9 },      // k binds: 1 -> 8 and 3 -> 9
        };
        long[] expecteds = { 3, 2, 0, 0, 3, 4, 0, 7, 16, 13 };

        int testNumber = 0;
        for (int i = 0; i < ks.Length; i++)
        {
            testNumber++;
            long result = MaxProfitKTransactions.MaxProfit(ks[i], pricesList[i]);
            Check(testNumber, result == expecteds[i], $"k={ks[i]}, prices={Fmt(pricesList[i])}"
                    + $" | Expected: {expecteds[i]}, Got: {result}");
        }

        // Cross-check against the exhaustive search on seeded random inputs.
        testNumber++;
        JavaRandom rng = new JavaRandom(2024);
        List<string> mismatches = new List<string>();
        for (int round = 0; round < 300; round++)
        {
            int[] prices = new int[rng.NextInt(9)];
            for (int i = 0; i < prices.Length; i++)
            {
                prices[i] = rng.NextInt(10);
            }
            int k = rng.NextInt(5);
            if (MaxProfitKTransactions.MaxProfit(k, prices) != MaxProfitKTransactions.BruteForce(k, prices))
            {
                mismatches.Add($"k={k} {Fmt(prices)}");
            }
        }
        string mismatchText = "[" + string.Join(", ", mismatches.Take(3)) + "]";
        Check(testNumber, mismatches.Count == 0, "300 seeded random cases match exhaustive search | Mismatches: "
                + mismatchText);

        testNumber++;
        Check(testNumber, MaxProfitKTransactions.MaxProfit(1, new[] { int.MinValue, int.MaxValue, 0, 0 }) == 0xFFFFFFFFL
                && MaxProfitKTransactions.MaxProfit(5, new[] { 0, int.MaxValue, 0, int.MaxValue }) == 2L * int.MaxValue,
                "profits beyond the int range are computed in longs");

        return failures > 0 ? 1 : 0;
    }
}
