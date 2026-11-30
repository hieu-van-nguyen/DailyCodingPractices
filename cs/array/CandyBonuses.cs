/*
 * This problem was asked by Atlassian.
 *
 * MegaCorp wants to give bonuses to its employees based on how many lines of
 * codes they have written. They would like to give the smallest positive
 * amount to each worker consistent with the constraint that if a developer
 * has written more lines of code than their neighbor, they should receive
 * more money.
 *
 * Given an array representing a line of seats of employees at MegaCorp,
 * determine how much each one should get paid.
 *
 * For example, given [10, 40, 200, 1000, 60, 30], you should return
 * [1, 2, 3, 4, 2, 1].
 */

#nullable enable
using System;
using System.Globalization;
using System.Linq;

namespace Dcp_array_CandyBonuses;

public static class CandyBonuses
{
    /// <summary>
    /// Returns the smallest positive pay for each worker such that anyone who wrote more lines than a neighbour
    /// is paid more than that neighbour.
    ///
    /// Two sweeps, one for each neighbour. Start everyone at 1 (the smallest positive amount). Left to
    /// right: whoever wrote more than the person on their left gets one more than that person. Right to left:
    /// whoever wrote more than the person on their right must also get more than that person, so take the
    /// larger of the current amount and one more than the right neighbour's. Each sweep only raises amounts,
    /// and only when a constraint demands it, so the result is the pointwise minimum satisfying everything.
    /// Equal neighbours impose no constraint.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// </summary>
    public static int[] Bonuses(int[] linesOfCode)
    {
        int n = linesOfCode.Length;
        int[] pay = new int[n];
        Array.Fill(pay, 1);
        for (int i = 1; i < n; i++)
        {
            if (linesOfCode[i] > linesOfCode[i - 1])
            {
                pay[i] = pay[i - 1] + 1;
            }
        }
        for (int i = n - 2; i >= 0; i--)
        {
            if (linesOfCode[i] > linesOfCode[i + 1])
            {
                pay[i] = Math.Max(pay[i], pay[i + 1] + 1);
            }
        }
        return pay;
    }

    /// <summary>
    /// Independent oracle: start at 1 and keep fixing violated neighbour constraints until none remain.
    /// </summary>
    public static int[] BonusesByRelaxation(int[] linesOfCode)
    {
        int n = linesOfCode.Length;
        int[] pay = new int[n];
        Array.Fill(pay, 1);
        bool changed = true;
        while (changed)
        {
            changed = false;
            for (int i = 0; i < n; i++)
            {
                for (int j = i - 1; j <= i + 1; j += 2)
                {
                    if (j >= 0 && j < n && linesOfCode[i] > linesOfCode[j] && pay[i] <= pay[j])
                    {
                        pay[i] = pay[j] + 1;
                        changed = true;
                    }
                }
            }
        }
        return pay;
    }
}

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return (int)(seed >>> (48 - bits));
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

public static class Fmt
{
    public static string Arr(int[] items)
    {
        return "[" + string.Join(", ", items) + "]";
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

        int[][][] testCases =
        {
            new int[][] { new int[] { 10, 40, 200, 1000, 60, 30 }, new int[] { 1, 2, 3, 4, 2, 1 } },
            new int[][] { new int[0], new int[0] },
            new int[][] { new int[] { 5 }, new int[] { 1 } },
            new int[][] { new int[] { 1, 2, 3, 4 }, new int[] { 1, 2, 3, 4 } },
            new int[][] { new int[] { 4, 3, 2, 1 }, new int[] { 4, 3, 2, 1 } },
            new int[][] { new int[] { 5, 5, 5 }, new int[] { 1, 1, 1 } },                 // equal neighbours: no constraint
            new int[][] { new int[] { 1, 3, 2, 2, 1 }, new int[] { 1, 2, 1, 2, 1 } },
            new int[][] { new int[] { 1, 2, 2 }, new int[] { 1, 2, 1 } },
            new int[][] { new int[] { 3, 1, 2, 1, 3 }, new int[] { 2, 1, 2, 1, 2 } },
            new int[][] { new int[] { 1, 3, 4, 5, 2 }, new int[] { 1, 2, 3, 4, 1 } },
        };

        int testNumber = 0;
        foreach (int[][] testCase in testCases)
        {
            testNumber++;
            int[] result = CandyBonuses.Bonuses(testCase[0]);
            Check(testNumber, result.SequenceEqual(testCase[1]), $"lines={Fmt.Arr(testCase[0])}"
                    + $" | Expected: {Fmt.Arr(testCase[1])}, Got: {Fmt.Arr(result)}");
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(93);
        int bad = 0;
        string firstBad = "";
        for (int round = 0; round < 500; round++)
        {
            int[] lines = new int[rng.NextInt(13)];
            for (int i = 0; i < lines.Length; i++)
            {
                lines[i] = rng.NextInt(7);
            }
            int[] result = CandyBonuses.Bonuses(lines);
            bool valid = true;
            foreach (int p in result)
            {
                if (p < 1)
                {
                    valid = false;
                }
            }
            for (int i = 0; i + 1 < lines.Length; i++)
            {
                if (lines[i] > lines[i + 1])
                {
                    valid &= result[i] > result[i + 1];
                }
                else if (lines[i] < lines[i + 1])
                {
                    valid &= result[i] < result[i + 1];
                }
            }
            if (!result.SequenceEqual(CandyBonuses.BonusesByRelaxation(lines)) || !valid)
            {
                if (bad == 0)
                {
                    firstBad = Fmt.Arr(lines);
                }
                bad++;
            }
        }
        Check(testNumber, bad == 0, "500 seeded random lines: every constraint holds and the amounts equal the relaxation oracle's minimum | Bad: "
                + (bad == 0 ? "[]" : firstBad));

        return failures > 0 ? 1 : 0;
    }
}
