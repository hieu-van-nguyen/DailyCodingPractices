/*
 * This problem was asked by Google.
 *
 * Find the minimum number of coins required to make n cents.
 *
 * You can use standard American denominations, that is, 1c, 5c, 10c, and
 * 25c.
 *
 * For example, given n = 16, return 3 since we can make it with a 10c, a
 * 5c, and a 1c.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_MinCoins;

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

public static class MinCoins
{
    /// <summary>Standard American denominations: 1c, 5c, 10c and 25c.</summary>
    public static readonly int[] UsCoins = { 1, 5, 10, 25 };

    /// <summary>Convenience overload using the standard US denominations.</summary>
    // Java's minCoins is renamed Compute (CS0542: member may not equal its type name).
    public static int? Compute(int n)
    {
        return Compute(n, UsCoins);
    }

    /// <summary>
    /// Classic coin-change DP: best[a] is the fewest coins summing to a, and best[a] = 1 + min(best[a - c]) over
    /// coins c &lt;= a. Works for any coin system. (For the standard US denominations a greedy "largest coin first"
    /// is also optimal, but greedy fails for other systems, e.g. coins {1, 3, 4} and n = 6; the DP does not.)
    ///
    /// Returns null if n cannot be made (impossible only for coin sets without a 1c coin). A negative n throws
    /// ArgumentException. Coins that are not positive are ignored.
    ///
    /// Time Complexity: O(n * len(coins))
    /// Space Complexity: O(n)
    /// </summary>
    public static int? Compute(int n, int[] coins)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }

        const int unreachable = int.MaxValue;
        int[] best = new int[n + 1];
        for (int amount = 1; amount <= n; amount++)
        {
            best[amount] = unreachable;
            foreach (int coin in coins)
            {
                if (coin > 0 && coin <= amount && best[amount - coin] != unreachable
                        && best[amount - coin] + 1 < best[amount])
                {
                    best[amount] = best[amount - coin] + 1;
                }
            }
        }
        if (best[n] == unreachable)
        {
            return null;
        }
        return best[n];
    }

    /// <summary>Greedy, valid only for the US denominations; used as a cross-check.</summary>
    public static int MinCoinsGreedyUs(int n)
    {
        int count = 0;
        for (int i = UsCoins.Length - 1; i >= 0; i--)
        {
            count += n / UsCoins[i];
            n %= UsCoins[i];
        }
        return count;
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

    private static string Str(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] testCases = new int[][]
        {
            new[] { 16, 3 },
            new[] { 0, 0 },
            new[] { 1, 1 },
            new[] { 4, 4 },
            new[] { 25, 1 },
            new[] { 30, 2 },
            new[] { 99, 9 },       // 3 quarters + 2 dimes + 4 pennies
            new[] { 41, 4 },       // 25 + 10 + 5 + 1
        };

        int testNumber = 0;
        foreach (int[] testCase in testCases)
        {
            testNumber++;
            int? loopResult = MinCoins.Compute(testCase[0]);
            Check(testNumber, loopResult != null && loopResult == testCase[1], $"minCoins({testCase[0]}) | Expected: "
                    + $"{testCase[1]}, Got: {Str(loopResult)}");
        }

        // A system where greedy is wrong: 6 = 3 + 3 (2 coins), greedy gives 4 + 1 + 1 (3).
        testNumber++;
        int? result = MinCoins.Compute(6, new[] { 1, 3, 4 });
        Check(testNumber, result != null && result == 2, $"coins (1, 3, 4), n=6 where greedy fails | Expected: 2, Got: {Str(result)}");

        testNumber++;
        result = MinCoins.Compute(7, new[] { 2, 4 });
        Check(testNumber, result == null, $"unreachable amount | Expected: null, Got: {Str(result)}");

        testNumber++;
        JavaRandom rng = new JavaRandom(5);
        List<int> mismatches = new List<int>();
        for (int round = 0; round < 200; round++)
        {
            int n = rng.NextInt(501);
            int? dp = MinCoins.Compute(n);
            if (dp == null || dp != MinCoins.MinCoinsGreedyUs(n))
            {
                mismatches.Add(n);
            }
        }
        string mismatchText = "[" + string.Join(", ", mismatches.Take(5)) + "]";
        Check(testNumber, mismatches.Count == 0, "DP matches greedy on 200 seeded random US amounts | Mismatches: "
                + mismatchText);

        testNumber++;
        try
        {
            MinCoins.Compute(-1);
            Check(testNumber, false, "n=-1 | Expected: ArgumentException, Got: no exception");
        }
        catch (ArgumentException)
        {
            Check(testNumber, true, "n=-1 raises ArgumentException");
        }

        return failures > 0 ? 1 : 0;
    }
}
