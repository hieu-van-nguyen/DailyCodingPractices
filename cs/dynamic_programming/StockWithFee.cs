/*
 * This problem was asked by Affirm.
 *
 * Given a array of numbers representing the stock prices of a company in
 * chronological order, write a function that calculates the maximum profit
 * you could have made from buying and selling that stock. You're also given
 * a number fee that represents a transaction fee for each buy and sell
 * transaction.
 *
 * You must buy before you can sell the stock, but you can make as many
 * transactions as you like.
 *
 * For example, given [1, 3, 2, 8, 4, 10] and fee = 2, you should return 9,
 * since you could buy the stock at 1 dollar, and sell at 8 dollars, and
 * then buy it at 4 dollars and sell it at 10 dollars. Since we did two
 * transactions, there is a 4 dollar fee, so we have 7 + 6 = 13 profit minus
 * 4 dollars of fees.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_StockWithFee;

public static class StockWithFee
{
    private static long AddExact(long a, long b)
    {
        return checked(a + b);
    }

    private static long SubtractExact(long a, long b)
    {
        return checked(a - b);
    }

    /// <summary>
    /// Two-state DP, one pass. <c>cash</c> is the best profit while holding no stock, <c>held</c> the best profit
    /// while holding one (price already paid). The fee is charged once per buy-sell round trip (as the prompt's
    /// example does: two transactions, a $4 fee), here at the moment of sale:
    ///
    ///     cash = max(cash, held + price - fee)    // sell today, or stay out
    ///     held = max(held, cash - price)          // buy today, or keep holding
    ///
    /// <c>held</c> starts as "not available" (the Python uses -infinity) because nothing is owned before day 0;
    /// a boolean flag plays that role so no sentinel value can overflow. The answer is <c>cash</c> after the last
    /// day; because doing nothing is allowed, it is never negative. Arithmetic uses checked add/subtract, so values
    /// beyond the long range throw <see cref="ArithmeticException"/> rather than silently wrapping.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static long MaxProfitWithFee(long[] prices, long fee)
    {
        long cash = 0;
        long held = 0;
        bool canHold = false;
        foreach (long price in prices)
        {
            if (canHold)
            {
                cash = Math.Max(cash, SubtractExact(AddExact(held, price), fee));
            }
            long buy = SubtractExact(cash, price);
            if (!canHold || buy > held)
            {
                held = buy;
                canHold = true;
            }
        }
        return cash;
    }

    /// <summary>Independent oracle: try every do-nothing / buy / sell choice per day (n small).</summary>
    public static long MaxProfitWithFeeBruteForce(long[] prices, long fee)
    {
        long[] best = { 0 };
        Explore(prices, fee, 0, false, 0, best);
        return best[0];
    }

    private static void Explore(long[] prices, long fee, int day, bool holding, long profit, long[] best)
    {
        if (day == prices.Length)
        {
            if (!holding)
            {
                best[0] = Math.Max(best[0], profit);
            }
            return;
        }
        Explore(prices, fee, day + 1, holding, profit, best);                              // do nothing
        if (holding)
        {
            Explore(prices, fee, day + 1, false, profit + prices[day] - fee, best);        // sell, pay the fee
        }
        else
        {
            Explore(prices, fee, day + 1, true, profit - prices[day], best);               // buy
        }
    }
}

/// <summary>Exact port of java.util.Random's 48-bit LCG (only the pieces the tests need).</summary>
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
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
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
            r = (int)((bound * (long)r) >> 31);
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

    // Java's Arrays.toString: [1, 2, 3].
    internal static string Fmt<T>(IEnumerable<T>? xs)
    {
        return xs == null ? "null" : "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] pricesCases =
        {
            new long[] { 1, 3, 2, 8, 4, 10 },
            new long[0],
            new long[] { 5 },
            new long[] { 5, 4, 3, 2, 1 },                // prices only fall: never trade
            new long[] { 1, 2, 3, 4, 5 },                // one long hold: 5 - 1 - 1
            new long[] { 1, 3, 7, 5, 10, 3 },            // buy 1 sell 7, buy 5 sell 10: 6 + 5 - 3 - 3 + ... see oracle
            new long[] { 1, 5 },                         // the fee exceeds the gain
            new long[] { 1, 4, 1, 4 },                   // two trips of 3, fee 1 each
            new long[] { 2, 2, 2 },
        };
        long[] fees = { 2, 2, 1, 0, 1, 3, 10, 1, 0 };
        long[] expecteds = { 9, 0, 0, 0, 3, 6, 0, 4, 0 };
        int number = 0;
        for (int i = 0; i < pricesCases.Length; i++)
        {
            number++;
            long result = StockWithFee.MaxProfitWithFee(pricesCases[i], fees[i]);
            Check(number, result == expecteds[i], "prices=" + Fmt(pricesCases[i]) + ", fee=" + fees[i]
                + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        JavaRandom rng = new JavaRandom(13);
        int bad = 0;
        for (int round = 0; round < 300; round++)
        {
            long[] prices = new long[rng.NextInt(9)];
            for (int i = 0; i < prices.Length; i++)
            {
                prices[i] = 1 + rng.NextInt(12);
            }
            long fee = rng.NextInt(5);
            if (StockWithFee.MaxProfitWithFee(prices, fee) != StockWithFee.MaxProfitWithFeeBruteForce(prices, fee))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "300 seeded random cases match the exhaustive search | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
