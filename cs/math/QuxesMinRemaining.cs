/*
 * This problem was asked by Facebook.
 *
 * On a mysterious island there are creatures known as Quxes which come in
 * three colors: red, green, and blue. One power of the Qux is that if two of
 * them are standing next to each other, they can transform into a single
 * creature of the third color.
 *
 * Given N Quxes standing in a line, determine the smallest number of them
 * remaining after any possible sequence of such transformations.
 *
 * For example, given the input ['R', 'G', 'B', 'G', 'B'], it is possible to
 * end up with a single Qux through the following steps:
 *
 *         Arrangement       |   Change
 * ----------------------------------------
 * ['R', 'G', 'B', 'G', 'B'] | (R, G) -> B
 * ['B', 'B', 'G', 'B']      | (B, G) -> R
 * ['B', 'R', 'B']           | (R, B) -> G
 * ['B', 'G']                | (B, G) -> R
 * ['R']                     |
 *
 * (In C# the line of Quxes is a string such as "RGBGB", one character per Qux.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_math_QuxesMinRemaining;

/// <summary>The exact java.util.Random 48-bit linear congruential generator.</summary>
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

public static class QuxesMinRemaining
{
    /// <summary>
    /// Closed form, from one invariant. A transformation changes the three colour counts (R, G, B) by
    /// (-1, -1, +1) in some order, so every count flips parity at once: the parities of the three counts always
    /// differ from each other in the same pattern. If all three counts have the same parity, that stays true
    /// after every move; one Qux left would be parities (1, 0, 0), which is impossible, so at least 2 must
    /// remain. Otherwise the line can always be reduced to a single Qux.
    /// Therefore, with counts r, g, b:
    /// <list type="bullet">
    /// <item>only one colour present (two counts are 0): nothing can combine, the answer is N;</item>
    /// <item>otherwise, if r, g and b all have the same parity: 2;</item>
    /// <item>otherwise: 1.</item>
    /// </list>
    /// (An empty line has 0.) Characters must be 'R', 'G' or 'B', otherwise ArgumentException.
    ///
    /// The answers 1 and 2 rely on a constructive argument (a mixed line can always make progress); the tests
    /// confirm the whole formula against an exhaustive search of every line of up to 8 Quxes.
    ///
    /// Time Complexity: O(N)
    /// Space Complexity: O(1)
    /// </summary>
    public static int MinQuxesRemaining(string quxes)
    {
        int r = 0;
        int g = 0;
        int b = 0;
        for (int i = 0; i < quxes.Length; i++)
        {
            switch (quxes[i])
            {
                case 'R':
                    r++;
                    break;
                case 'G':
                    g++;
                    break;
                case 'B':
                    b++;
                    break;
                default:
                    throw new ArgumentException("quxes must be 'R', 'G' or 'B'");
            }
        }
        int zeros = (r == 0 ? 1 : 0) + (g == 0 ? 1 : 0) + (b == 0 ? 1 : 0);
        if (zeros >= 2)
        {
            return quxes.Length;
        }
        if (r % 2 == g % 2 && g % 2 == b % 2)
        {
            return 2;
        }
        return 1;
    }

    /// <summary>Independent oracle: try every possible sequence of merges (memoised on the arrangement).</summary>
    public static int MinQuxesRemainingBySearch(string quxes)
    {
        return Best(quxes, new Dictionary<string, int>());
    }

    private static char Third(char a, char b)
    {
        return (char)('R' + 'G' + 'B' - a - b);
    }

    private static int Best(string line, Dictionary<string, int> memo)
    {
        if (memo.TryGetValue(line, out int cached))
        {
            return cached;
        }
        int smallest = line.Length;
        for (int i = 0; i + 1 < line.Length; i++)
        {
            if (line[i] != line[i + 1])
            {
                string merged = line.Substring(0, i) + Third(line[i], line[i + 1]).ToString() + line.Substring(i + 2);
                smallest = Math.Min(smallest, Best(merged, memo));
            }
        }
        memo[line] = smallest;
        return smallest;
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

    /// <summary>Every string over R, G, B of the given length.</summary>
    private static void AllLines(string prefix, int length, List<string> output)
    {
        if (prefix.Length == length)
        {
            output.Add(prefix);
            return;
        }
        foreach (char c in "RGB")
        {
            AllLines(prefix + c.ToString(), length, output);
        }
    }

    /// <summary>Java's subList(0, min(3, size)).toString(): up to the first three entries as [a, b, c].</summary>
    private static string Head(List<string> items)
    {
        return "[" + string.Join(", ", items.Take(3)) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int result = QuxesMinRemaining.MinQuxesRemaining("RGBGB");
        Check(1, result == 1, "prompt example reduces to a single Qux | Expected: 1, Got: " + result);

        string[] lines = { "", "R", "RRR", "RG", "RGB", "RRGG", "RRG", "RRGGBB", "RGG" };
        int[] expected = { 0, 1, 3, 1, 2, 2, 1, 2, 1 };
        int number = 1;
        for (int i = 0; i < lines.Length; i++)
        {
            number++;
            result = QuxesMinRemaining.MinQuxesRemaining(lines[i]);
            int oracle = QuxesMinRemaining.MinQuxesRemainingBySearch(lines[i]);
            Check(number, result == expected[i] && expected[i] == oracle, (lines[i].Length == 0 ? "(empty)" : lines[i])
                    + " | Expected: " + expected[i] + ", Got: " + result + ", search says: " + oracle);
        }

        number++;
        List<string> bad = new List<string>();
        int total = 0;
        for (int length = 0; length <= 8; length++)
        {
            List<string> all = new List<string>();
            AllLines("", length, all);
            foreach (string line in all)
            {
                total++;
                if (QuxesMinRemaining.MinQuxesRemaining(line) != QuxesMinRemaining.MinQuxesRemainingBySearch(line))
                {
                    bad.Add(line);
                }
            }
        }
        Check(number, bad.Count == 0 && total == 9841, "all " + total + " lines of 0-8 Quxes match exhaustive search | Bad: "
                + Head(bad));

        number++;
        JavaRandom rng = new JavaRandom(110);
        bad = new List<string>();
        for (int round = 0; round < 60; round++)
        {
            StringBuilder sb = new StringBuilder();
            int length = 9 + rng.NextInt(3);
            for (int i = 0; i < length; i++)
            {
                sb.Append("RGB"[rng.NextInt(3)]);
            }
            string line = sb.ToString();
            if (QuxesMinRemaining.MinQuxesRemaining(line) != QuxesMinRemaining.MinQuxesRemainingBySearch(line))
            {
                bad.Add(line);
            }
        }
        Check(number, bad.Count == 0, "60 seeded random lines of 9-11 Quxes also match | Bad: "
                + Head(bad));

        number++;
        List<string> sixes = new List<string>();
        AllLines("", 6, sixes);
        HashSet<int> results = new HashSet<int>();
        foreach (string line in sixes)
        {
            results.Add(QuxesMinRemaining.MinQuxesRemaining(line));
        }
        Check(number, results.SetEquals(new int[] { 1, 2, 6 }), "on 6 Quxes the answers 1, 2 and 6 all occur | Got: "
                + "[" + string.Join(", ", results.OrderBy(x => x)) + "]");

        number++;
        try
        {
            QuxesMinRemaining.MinQuxesRemaining("RX");
            Check(number, false, "colour 'X' | Expected: ArgumentException");
        }
        catch (ArgumentException)
        {
            Check(number, true, "an unknown colour raises ArgumentException");
        }

        return failures > 0 ? 1 : 0;
    }
}
