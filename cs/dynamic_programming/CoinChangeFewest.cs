/*
 * This problem was asked by WeWork.
 *
 * You are given an array of integers representing coin denominations and a total amount of money.
 *
 * Write a function to compute the fewest number of coins needed to make up that amount. If it is not possible to make that amount, return null.
 *
 * For example, given an array of [1, 5, 10] and an amount 56, return 7 since we can use 5 dimes, 1 nickel, and 1 penny.
 *
 * Given an array of [5, 8] and an amount 15, return 3 since we can use 5 5-cent coins
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_CoinChangeFewest;

/// <summary>java.util.Random's exact 48-bit linear congruential generator, so seeded tests see Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + 0xBL) & Mask;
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
            return (int)((bound * (long)r) >> 31);
        }
        int u = r;
        r = u % bound;
        while (unchecked(u - r + m) < 0)
        {
            u = Next(31);
            r = u % bound;
        }
        return r;
    }
}

public static class CoinChangeFewest
{
    /// <summary>
    /// Classic unbounded-coin DP. best[a] is the fewest coins that sum to a: best[0] = 0 and
    /// best[a] = 1 + min(best[a - c]) over coins c &lt;= a with best[a - c] defined. Amounts that no combination
    /// reaches stay unreachable (-1 internally). A greedy "largest coin first" is NOT enough in general (coins
    /// [1, 3, 4] and amount 6 needs 3 + 3, not 4 + 1 + 1), so the table is used. Returns null when the amount
    /// cannot be made (for [5, 8] and 12, say).
    ///
    /// coins must be positive integers (duplicates are harmless); the amount a non-negative integer, otherwise
    /// ArgumentException. Amount 0 needs 0 coins. (Python's checks for floats, strings and booleans
    /// are unexpressible in C#: the parameter types already rule them out.)
    ///
    /// Time Complexity: O(amount * number of coins)
    /// Space Complexity: O(amount)
    /// </summary>
    public static int? FewestCoins(int[] coins, int amount)
    {
        if (amount < 0)
        {
            throw new ArgumentException("amount must be a non-negative integer");
        }
        int[] denominations = coins.Distinct().OrderBy(v => v).ToArray();
        foreach (int c in denominations)
        {
            if (c <= 0)
            {
                throw new ArgumentException("coin denominations must be positive integers");
            }
        }
        int[] best = new int[amount + 1];
        Array.Fill(best, -1);
        best[0] = 0;
        for (int target = 1; target <= amount; target++)
        {
            foreach (int coin in denominations)
            {
                if (coin > target)
                {
                    break;
                }
                int previous = best[target - coin];
                if (previous != -1 && (best[target] == -1 || previous + 1 < best[target]))
                {
                    best[target] = previous + 1;
                }
            }
        }
        return best[amount] == -1 ? null : best[amount];
    }

    /// <summary>Independent oracle: breadth-first search over running totals; the first time the amount is reached is the fewest coins.</summary>
    public static int? FewestCoinsByBfs(int[] coins, int amount)
    {
        HashSet<long> seen = new HashSet<long>();
        seen.Add(0L);
        Queue<long[]> queue = new Queue<long[]>();
        queue.Enqueue(new long[] { 0, 0 });
        while (queue.Count > 0)
        {
            long[] state = queue.Dequeue();
            long total = state[0];
            long used = state[1];
            if (total == amount)
            {
                return (int)used;
            }
            foreach (int coin in coins)
            {
                if (total + coin <= amount && !seen.Contains(total + coin))
                {
                    seen.Add(total + coin);
                    queue.Enqueue(new long[] { total + coin, used + 1 });
                }
            }
        }
        return null;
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

    /// <summary>Java prints a null Integer as "null".</summary>
    private static string Str(int? x)
    {
        return x.HasValue ? x.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int? result = CoinChangeFewest.FewestCoins(new[] { 1, 5, 10 }, 56);
        Check(1, result == 7, $"prompt example 1: 56 with [1, 5, 10] | Expected: 7, Got: {Str(result)}");

        result = CoinChangeFewest.FewestCoins(new[] { 5, 8 }, 15);
        Check(2, result == 3, $"prompt example 2: 15 with [5, 8] | Expected: 3, Got: {Str(result)}");

        int[][] coinSets =
        {
            new[] { 1, 5, 10 }, new[] { 5, 8 }, new[] { 5, 8 }, new[] { 2 }, new[] { 2 }, new[] { 1 }, new[] { 1, 3, 4 },
            new[] { 3, 4, 1 }, new[] { 186, 419, 83, 408 }, new[] { 5, 8 }, new[] { 7, 7, 7 }, new int[0], new int[0],
        };
        int[] amounts = { 0, 12, 16, 3, 4, 7, 6, 6, 6249, 1, 21, 0, 5 };
        int?[] expecteds = { 0, null, 2, null, 2, 7, 2, 2, 20, null, 3, 0, null };
        int testNumber = 2;
        for (int i = 0; i < coinSets.Length; i++)
        {
            testNumber++;
            int? got = CoinChangeFewest.FewestCoins(coinSets[i], amounts[i]);
            Check(testNumber, got == expecteds[i] && got == CoinChangeFewest.FewestCoinsByBfs(coinSets[i], amounts[i]),
                $"coins {Fmt(coinSets[i])}, amount {amounts[i]} | Expected: {Str(expecteds[i])}"
                    + $", Got: {Str(got)}");
        }

        testNumber++;
        // Python also feeds floats, strings and booleans here; those cannot be expressed with int parameters.
        var invalid = new[]
        {
            (Coins: new[] { 1, 2 }, Amount: -1),
            (Coins: new[] { 0, 1 }, Amount: 3),
            (Coins: new[] { -2, 1 }, Amount: 3),
        };
        List<string> accepted = new List<string>();
        foreach (var input in invalid)
        {
            try
            {
                CoinChangeFewest.FewestCoins(input.Coins, input.Amount);
                accepted.Add(Fmt(input.Coins) + "/" + input.Amount);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(testNumber, accepted.Count == 0,
            $"negative amounts and non-positive coins raise ArgumentException | Accepted: {Fmt(accepted)}");

        testNumber++;
        JavaRandom rng = new JavaRandom(188);
        int bad = 0;
        int impossible = 0;
        for (int round = 0; round < 1500; round++)
        {
            int[] coins = new int[rng.NextInt(5)];
            for (int i = 0; i < coins.Length; i++)
            {
                coins[i] = 1 + rng.NextInt(12);
            }
            int amount = rng.NextInt(61);
            int? got = CoinChangeFewest.FewestCoins(coins, amount);
            if (got == null)
            {
                impossible++;
            }
            if (got != CoinChangeFewest.FewestCoinsByBfs(coins, amount))
            {
                bad++;
            }
        }
        Check(testNumber, bad == 0 && impossible > 100,
            $"1500 seeded random cases ({impossible} impossible) match breadth-first search | Bad: {bad}");

        testNumber++;
        Check(testNumber, CoinChangeFewest.FewestCoins(new[] { 1, 5, 10, 25, 50, 100 }, 100_000) == 1000
                && CoinChangeFewest.FewestCoins(new[] { 2, 4 }, 99_999) == null,
            "amounts of 100000 run in O(amount * coins)");

        testNumber++;
        // Java-only: a coin as large as int.MaxValue must neither overflow nor be wrongly used.
        Check(testNumber, CoinChangeFewest.FewestCoins(new[] { int.MaxValue }, 10) == null
                && CoinChangeFewest.FewestCoins(new[] { int.MaxValue, 3 }, 9) == 3
                && CoinChangeFewest.FewestCoinsByBfs(new[] { int.MaxValue, 3 }, 9) == 3,
            "extreme coin values (int.MaxValue) are handled without overflow");

        return failures > 0 ? 1 : 0;
    }
}
