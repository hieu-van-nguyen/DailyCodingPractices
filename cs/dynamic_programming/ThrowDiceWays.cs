/*
 * This problem was asked by Spotify.
 *
 * Write a function, throwDice(N, faces, total), that determines how many
 * ways it is possible to throw N dice with some number of faces each to get a
 * specific total.
 *
 * For example, throwDice(3, 6, 7) should equal 15
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_dynamic_programming_ThrowDiceWays;

public static class ThrowDiceWays
{
    /// <summary>
    /// Counts ordered outcomes (the dice are distinguishable: 1+2 and 2+1 are different throws), which is what
    /// gives 15 for three six-sided dice summing to 7.
    ///
    /// DP over the number of dice: ways[t] = number of ways the dice thrown so far sum to t. One more die adds a
    /// value 1..faces, so
    ///
    ///     new[t] = ways[t-1] + ways[t-2] + ... + ways[t-faces],
    ///
    /// a window sum maintained incrementally (add the entering entry, drop the leaving one) instead of re-summed,
    /// so one die costs O(total) rather than O(total * faces). Sums above <c>total</c> are never needed and are
    /// not stored. The counts are BigIntegers because they grow like faces^n (the tests use 6^60).
    ///
    /// n = 0 dice has exactly one way to make a total of 0 and none to make anything else. Throws
    /// ArgumentException for negative n or faces; a negative total has 0 ways. The table holds total + 1
    /// entries, so total must fit an int array.
    ///
    /// Time Complexity: O(n * total)
    /// Space Complexity: O(total)
    /// </summary>
    public static BigInteger ThrowDice(int n, int faces, int total)
    {
        if (n < 0 || faces < 0)
        {
            throw new ArgumentException("n and faces must not be negative");
        }
        if (total < 0)
        {
            return BigInteger.Zero;
        }

        BigInteger[] ways = new BigInteger[total + 1];
        Array.Fill(ways, BigInteger.Zero);
        ways[0] = BigInteger.One;
        for (int die = 0; die < n; die++)
        {
            BigInteger[] next = new BigInteger[total + 1];
            BigInteger window = BigInteger.Zero;                   // sum of ways[t - faces .. t - 1]
            for (int t = 0; t <= total; t++)
            {
                next[t] = window;
                window = window + ways[t];
                if (t - faces >= 0)
                {
                    window = window - ways[t - faces];
                }
            }
            ways = next;
        }
        return ways[total];
    }

    /// <summary>Independent oracle: enumerate every outcome (a plain recursion over the dice).</summary>
    public static long ThrowDiceBruteForce(int n, int faces, int total)
    {
        if (n == 0)
        {
            return total == 0 ? 1 : 0;
        }
        long count = 0;
        for (int face = 1; face <= faces; face++)
        {
            count += ThrowDiceBruteForce(n - 1, faces, total - face);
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

    // Java's List.toString: [a, b, c].
    internal static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] cases =
        {
            new[] { 3, 6, 7 }, new[] { 2, 6, 7 }, new[] { 1, 6, 3 }, new[] { 1, 6, 7 }, new[] { 2, 6, 12 },
            new[] { 2, 6, 13 }, new[] { 3, 6, 10 }, new[] { 3, 6, 3 }, new[] { 3, 6, 18 },
            new[] { 3, 6, 2 }, new[] { 4, 6, 14 }, new[] { 2, 2, 3 }, new[] { 5, 1, 5 }, new[] { 0, 6, 0 },
            new[] { 0, 6, 1 }, new[] { 3, 0, 0 }, new[] { 2, 6, -1 },
        };
        long[] expecteds = { 15, 6, 1, 0, 1, 0, 27, 1, 1, 0, 146, 2, 1, 1, 0, 0, 0 };
        int number = 0;
        for (int i = 0; i < cases.Length; i++)
        {
            number++;
            BigInteger result = ThrowDiceWays.ThrowDice(cases[i][0], cases[i][1], cases[i][2]);
            Check(number, result == new BigInteger(expecteds[i]), "throwDice(" + cases[i][0] + ", "
                + cases[i][1] + ", " + cases[i][2] + ") | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        List<string> bad = new List<string>();
        for (int n = 0; n < 5; n++)
        {
            for (int faces = 0; faces < 6; faces++)
            {
                for (int total = -1; total < 27; total++)
                {
                    if (ThrowDiceWays.ThrowDice(n, faces, total) != new BigInteger(ThrowDiceWays.ThrowDiceBruteForce(n, faces, total)))
                    {
                        bad.Add("(" + n + ", " + faces + ", " + total + ")");
                    }
                }
            }
        }
        Check(number, bad.Count == 0, "n 0..4, faces 0..5, every total: matches full enumeration | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        bad = new List<string>();
        for (int n = 1; n < 7; n++)
        {
            for (int faces = 1; faces < 8; faces++)
            {
                for (int total = 0; total < n * faces + 3; total++)
                {
                    if (ThrowDiceWays.ThrowDice(n, faces, total) != ThrowDiceWays.ThrowDice(n, faces, n * (faces + 1) - total))
                    {
                        bad.Add("(" + n + ", " + faces + ", " + total + ")");
                    }
                }
            }
        }
        Check(number, bad.Count == 0, "symmetry: total t and N*(faces+1) - t have equally many ways | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        int diceCount = 60;
        int diceFaces = 6;
        BigInteger everything = BigInteger.Zero;
        for (int total = 0; total <= diceCount * diceFaces; total++)
        {
            everything = everything + ThrowDiceWays.ThrowDice(diceCount, diceFaces, total);
        }
        Check(number, everything == BigInteger.Pow(new BigInteger(diceFaces), diceCount),
            "60 dice: counts over all totals add up to exactly 6^60");

        number++;
        int[][] invalidArgs = { new[] { -1, 6, 3 }, new[] { 2, -1, 3 } };
        foreach (int[] invalidArg in invalidArgs)
        {
            string label = "(" + invalidArg[0] + ", " + invalidArg[1] + ", " + invalidArg[2] + ")";
            try
            {
                ThrowDiceWays.ThrowDice(invalidArg[0], invalidArg[1], invalidArg[2]);
                Check(number, false, label + " | Expected: IllegalArgumentException");
            }
            catch (ArgumentException)
            {
                Check(number, true, label + " raises IllegalArgumentException");
            }
            number++;
        }

        return failures > 0 ? 1 : 0;
    }
}
