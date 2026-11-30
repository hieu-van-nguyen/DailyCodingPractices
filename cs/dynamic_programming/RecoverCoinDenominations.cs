/*
 * This problem was asked by Snapchat.
 *
 * You are given an array of length N, where each element i represents the
 * number of ways we can produce i units of change. For example, [1, 0, 1, 1,
 * 2] would indicate that there is only one way to make 0, 2, or 3 units, and
 * two ways of making 4 units.
 *
 * Given such an array, determine the denominations that must be in use. In
 * the case above, for example, there must be coins with value 2, 3, and 4
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_RecoverCoinDenominations;

public static class RecoverCoinDenominations
{
    private static long AddExact(long a, long b)
    {
        return checked(a + b);
    }

    /// <summary>
    /// The forward direction: ways[i] = number of combinations of the coins (each usable any number of times,
    /// order not mattering) that sum to i, for i = 0..n-1. Classic unbounded coin-change counting. For n below 1
    /// the result is still <c>[1]</c> (the Python <c>[1] + [0] * (n - 1)</c> behaves the same way). Coins must be
    /// positive; counts that overflow a long throw <see cref="ArithmeticException"/>.
    ///
    /// Time Complexity: O(coins * n)
    /// Space Complexity: O(n)
    /// </summary>
    public static long[] WaysFromCoins(int[] coins, int n)
    {
        long[] ways = new long[Math.Max(n, 1)];
        ways[0] = 1;
        foreach (int coin in coins)
        {
            if (coin < 1)
            {
                throw new ArgumentException("coins must be positive");
            }
            for (int amount = coin; amount < n; amount++)
            {
                ways[amount] = AddExact(ways[amount], ways[amount - coin]);
            }
        }
        return ways;
    }

    /// <summary>
    /// Runs the coin-change DP in reverse. Keep <c>current</c>, the ways array produced by the coins found so far
    /// (starting with only 'one way to make 0'). Sweep amounts upwards; at amount i:
    /// if current[i] == ways[i], no coin of value i is needed;
    /// if current[i] is less than ways[i], the shortfall can only be explained by a coin worth exactly i (it adds one
    /// way to make i: the coin by itself), so i is a denomination: add it to <c>current</c> with the usual
    /// unbounded update;
    /// if current[i] is greater than ways[i], no set of coins fits: ArgumentException.
    /// Smaller coins are always settled before larger amounts are examined, so each decision is forced. At the end
    /// <c>current</c> must equal <c>ways</c> exactly (e.g. a shortfall of 2 at one amount is impossible: a single
    /// new coin only adds 1), otherwise ArgumentException.
    ///
    /// The denominations of a valid array are unique. For [1, 0, 1, 1, 2] the answer is [2, 3, 4]. ways[0] must
    /// be 1 (one way, using no coins), and the array must not be empty (or null). A count that would overflow a
    /// long can never equal the (long) target, so it is reported as an invalid array as well.
    ///
    /// Time Complexity: O(N * D), D = number of denominations found (at most N)
    /// Space Complexity: O(N)
    /// </summary>
    public static List<int> RecoverDenominations(long[]? ways)
    {
        if (ways == null || ways.Length == 0 || ways[0] != 1)
        {
            throw new ArgumentException("ways[0] must be 1: there is exactly one way to make 0");
        }
        foreach (long w in ways)
        {
            if (w < 0)
            {
                throw new ArgumentException("counts must be non-negative integers");
            }
        }
        int n = ways.Length;
        long[] current = new long[n];
        current[0] = 1;
        List<int> coins = new List<int>();
        try
        {
            for (int amount = 1; amount < n; amount++)
            {
                if (current[amount] > ways[amount])
                {
                    throw new ArgumentException(
                        "no coin set gives " + ways[amount] + " ways to make " + amount);
                }
                if (current[amount] < ways[amount])
                {
                    coins.Add(amount);
                    for (int total = amount; total < n; total++)
                    {
                        current[total] = AddExact(current[total], current[total - amount]);
                    }
                }
            }
        }
        catch (ArithmeticException)
        {
            throw new ArgumentException("the array is not the ways-to-make-change of any set of coins");
        }
        if (!current.SequenceEqual(ways))
        {
            throw new ArgumentException("the array is not the ways-to-make-change of any set of coins");
        }
        return coins;
    }

    /// <summary>
    /// Independent oracle for small arrays: try every subset of the values 1..N-1 as a coin set, compute its ways
    /// array going forward, and return the subsets that match (there is at most one).
    /// </summary>
    public static List<List<int>> DenominationsBySubsets(long[] ways)
    {
        int n = ways.Length;
        List<List<int>> matches = new List<List<int>>();
        int values = Math.Max(n - 1, 0);
        for (int mask = 0; mask < (1 << values); mask++)
        {
            List<int> coins = new List<int>();
            for (int bit = 0; bit < values; bit++)
            {
                if ((mask & (1 << bit)) != 0)
                {
                    coins.Add(bit + 1);
                }
            }
            if (WaysFromCoins(coins.ToArray(), n).SequenceEqual(ways))
            {
                matches.Add(coins);
            }
        }
        return matches;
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

    // Java's List/array toString: [1, 2, 3] (null prints as "null").
    internal static string Fmt<T>(IEnumerable<T>? xs)
    {
        return xs == null ? "null" : "[" + string.Join(", ", xs) + "]";
    }

    // Collections.shuffle(list, rnd): for (i = size; i > 1; i--) swap(list, i - 1, rnd.nextInt(i)).
    internal static void Shuffle<T>(List<T> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }

    internal static bool SameList(List<int> a, List<int>? b)
    {
        return b != null && a.SequenceEqual(b);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<int> prompt = RecoverCoinDenominations.RecoverDenominations(new long[] { 1, 0, 1, 1, 2 });
        Check(1, prompt.SequenceEqual(new[] { 2, 3, 4 }), "prompt example | Expected: [2, 3, 4], Got: " + Fmt(prompt));
        Check(2, RecoverCoinDenominations.WaysFromCoins(new[] { 2, 3, 4 }, 5).SequenceEqual(new long[] { 1, 0, 1, 1, 2 }),
            "going forward from [2, 3, 4] gives the prompt's array back");

        long[][] waysCases =
        {
            new long[] { 1 },
            new long[] { 1, 1 },
            new long[] { 1, 1, 1, 1, 1 },                          // only pennies: one way to make anything
            new long[] { 1, 1, 2, 2, 3, 3 },
            new long[] { 1, 0, 1, 0, 1, 0, 1 },
            new long[] { 1, 1, 2, 3, 4, 5, 7, 8, 10, 12, 14 },     // partitions into parts of size at most 3
        };
        int[][] expecteds =
        {
            new int[0], new[] { 1 }, new[] { 1 }, new[] { 1, 2 }, new[] { 2 }, new[] { 1, 2, 3 },
        };
        int number = 2;
        for (int i = 0; i < waysCases.Length; i++)
        {
            number++;
            List<int> result = RecoverCoinDenominations.RecoverDenominations(waysCases[i]);
            long[] forward = RecoverCoinDenominations.WaysFromCoins(result.ToArray(), waysCases[i].Length);
            Check(number, result.SequenceEqual(expecteds[i]) && forward.SequenceEqual(waysCases[i]),
                "ways=" + Fmt(waysCases[i]) + " | Expected: " + Fmt(expecteds[i]) + ", Got: " + Fmt(result));
        }

        number++;
        // The Python case [1, 0.5] (a non-integer count) cannot be expressed with long[]; null stands in for it.
        List<long[]?> invalid = new List<long[]?>
        {
            new long[0], new long[] { 0 }, new long[] { 2 }, new long[] { 1, 2 }, new long[] { 1, 0, 0, 2 },
            new long[] { 1, 3, 3 }, new long[] { 1, -1 }, null,
        };
        List<string> errors = new List<string>();
        foreach (long[]? badInput in invalid)
        {
            try
            {
                RecoverCoinDenominations.RecoverDenominations(badInput);
                errors.Add(Fmt(badInput));
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, errors.Count == 0,
            "arrays no coin set can produce raise IllegalArgumentException | Accepted: " + Fmt(errors));

        number++;
        JavaRandom rng = new JavaRandom(129);
        List<string> badCoins = new List<string>();
        for (int round = 0; round < 500; round++)
        {
            int n = 1 + rng.NextInt(30);
            List<int> coins = new List<int>();
            if (n > 1)
            {
                List<int> pool = new List<int>();
                for (int v = 1; v < n; v++)
                {
                    pool.Add(v);
                }
                Shuffle(pool, rng);
                int size = rng.NextInt(Math.Min(5, n - 1) + 1);
                coins.AddRange(pool.GetRange(0, size));
                coins.Sort();
            }
            long[] ways = RecoverCoinDenominations.WaysFromCoins(coins.ToArray(), n);
            // only coins that fit below n leave a trace in the first n entries; all of them do here
            if (!RecoverCoinDenominations.RecoverDenominations(ways).SequenceEqual(coins))
            {
                badCoins.Add(Fmt(coins) + " n=" + n);
            }
        }
        Check(number, badCoins.Count == 0,
            "500 seeded random coin sets: generate the ways array, recover the coins exactly | Bad: "
                + Fmt(badCoins.GetRange(0, Math.Min(2, badCoins.Count))));

        number++;
        List<string> badArrays = new List<string>();
        int validCount = 0;
        int invalidCount = 0;
        for (int round = 0; round < 1500; round++)
        {
            int n = 1 + rng.NextInt(8);
            long[] ways = new long[n];
            ways[0] = 1;
            for (int i = 1; i < n; i++)
            {
                ways[i] = rng.NextInt(4);
            }
            List<List<int>> oracle = RecoverCoinDenominations.DenominationsBySubsets(ways);
            List<int>? result;
            try
            {
                result = RecoverCoinDenominations.RecoverDenominations(ways);
            }
            catch (ArgumentException)
            {
                result = null;
            }
            if (result != null)
            {
                validCount++;
            }
            else
            {
                invalidCount++;
            }
            if ((oracle.Count == 0 && result != null) || (oracle.Count != 0 && !SameList(oracle[0], result))
                || oracle.Count > 1)
            {
                badArrays.Add(Fmt(ways));
            }
        }
        bool allOk = badArrays.Count == 0 && validCount > 100 && invalidCount > 100;
        Check(number, allOk, "1500 seeded random small arrays: accepted exactly when some coin set produces them, "
            + "with the same answer as trying every subset (" + validCount + " valid, " + invalidCount
            + " not) | Bad: " + Fmt(badArrays.GetRange(0, Math.Min(2, badArrays.Count))));

        return failures > 0 ? 1 : 0;
    }
}
