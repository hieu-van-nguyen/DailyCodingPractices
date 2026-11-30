/*
 * This problem was asked by Square.
 *
 * In front of you is a row of N coins, with values v1, v1, ..., vn.
 *
 * You are asked to play the following game. You and an opponent take turns
 * choosing either the first or last coin from the row, removing it from the
 * row, and receiving the value of the coin.
 *
 * Write a program that returns the maximum amount of money you can win with
 * certainty, if you move first, assuming your opponent plays optimally
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_CoinGameFirstPlayer;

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

public static class CoinGameFirstPlayer
{
    /// <summary>Equivalent of Java's Math.floorDiv(long, long) for a positive divisor.</summary>
    private static long FloorDiv(long x, long y)
    {
        long q = x / y;
        if ((x % y != 0) && ((x < 0) != (y < 0)))
        {
            q--;
        }
        return q;
    }

    /// <summary>
    /// Work with the score *difference* (mover minus opponent). Let diff[i][j] be the best difference the player to
    /// move can force on the coins i..j. Taking the left coin gains coins[i] and leaves the opponent the best
    /// diff[i+1][j] on the rest, so the net is coins[i] - diff[i+1][j]; likewise for the right end:
    ///
    /// diff[i][j] = max(coins[i] - diff[i+1][j], coins[j] - diff[i][j-1])
    ///
    /// With total T and optimal difference D, the first player's amount is (T + D) / 2. Only one diagonal band of
    /// the table is live at a time, so a single 1-D array is enough, filled by growing window length.
    ///
    /// Returns 0 for an empty row. Coin values are non-negative longs (the sum and the differences are
    /// assumed to fit in a long).
    ///
    /// Time Complexity: O(n^2)
    /// Space Complexity: O(n)
    /// </summary>
    public static long MaxGuaranteedAmount(long[] coins)
    {
        int n = coins.Length;
        if (n == 0)
        {
            return 0;
        }

        long[] diff = (long[])coins.Clone();                       // windows of length 1: take the only coin
        for (int length = 2; length <= n; length++)
        {
            long[] next = new long[n - length + 1];
            for (int i = 0; i < next.Length; i++)
            {
                next[i] = Math.Max(coins[i] - diff[i + 1], coins[i + length - 1] - diff[i]);
            }
            diff = next;
        }
        long total = 0;
        foreach (long c in coins)
        {
            total += c;
        }
        return FloorDiv(total + diff[0], 2);
    }

    /// <summary>Independent oracle: plain recursive minimax over the actual game, tracking real scores.</summary>
    public static long MaxGuaranteedAmountMinimax(long[] coins)
    {
        return Best(coins, 0, coins.Length - 1);
    }

    private static long Best(long[] coins, int i, int j)
    {
        if (i > j)
        {
            return 0;
        }
        long total = 0;
        for (int k = i; k <= j; k++)
        {
            total += coins[k];
        }
        // What the mover keeps = this window's total minus what the opponent then gets.
        return Math.Max(total - Best(coins, i + 1, j), total - Best(coins, i, j - 1));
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

        long[][] inputs =
        {
            new long[] { 1, 2, 3 },                  // take 3, opponent takes 2, take 1
            new long[] { 1, 2, 3, 4 },               // take 4; the opponent's best answer leaves 6 for me
            new long[] { 5 },
            new long[0],
            new long[] { 2, 2, 2, 2 },
            new long[] { 4, 4 },
            new long[] { 8, 15, 3, 7 },              // take 7, the opponent is forced into 8 or 3 and I take 15
            new long[] { 1, 100, 1 },                // either end gives the opponent the 100, then I take the last 1
            new long[] { 3, 9, 1, 2 },               // take 2: the opponent takes 3 or 1 and I take the 9
        };
        long[] expecteds = { 4, 6, 5, 0, 4, 4, 22, 2, 11 };

        int testNumber = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            testNumber++;
            long result = CoinGameFirstPlayer.MaxGuaranteedAmount(inputs[i]);
            Check(testNumber, result == expecteds[i],
                $"coins={Fmt(inputs[i])} | Expected: {expecteds[i]}, Got: {result}");
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(40);
        int bad = 0;
        for (int round = 0; round < 400; round++)
        {
            long[] coins = new long[rng.NextInt(11)];
            for (int i = 0; i < coins.Length; i++)
            {
                coins[i] = rng.NextInt(21);
            }
            if (CoinGameFirstPlayer.MaxGuaranteedAmount(coins) != CoinGameFirstPlayer.MaxGuaranteedAmountMinimax(coins))
            {
                bad++;
            }
        }
        Check(testNumber, bad == 0, $"400 seeded random rows match the recursive minimax | Bad: {bad}");

        testNumber++;
        long[] sixCoins = { 1, 2, 3, 4, 5, 6 };
        long mine = CoinGameFirstPlayer.MaxGuaranteedAmount(sixCoins);
        long sum = sixCoins.Sum();
        Check(testNumber, mine >= sum - mine, $"the first player never ends up behind | Got: {mine} of {sum}");

        return failures > 0 ? 1 : 0;
    }
}
