/*
 * This problem was asked by Facebook.
 *
 * A builder is looking to build a row of N houses that can be of K different
 * colors. He has a goal of minimizing cost while ensuring that no two
 * neighboring houses are of the same color.
 *
 * Given an N by K matrix where the nth row and kth column represents the cost
 * to build the nth house with kth color, return the minimum cost which
 * achieves this goal.
 *
 * Design note: if N > 1 and K == 1, there is no valid coloring (every house
 * would be forced to share the one available color with its neighbor), so
 * this implementation throws ArgumentException rather than returning a bogus number.
 */

#nullable enable
using System;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_PaintHouse;

public static class PaintHouse
{
    /// <summary>
    /// Row-by-row DP. For each house, the best cost to paint it color c is
    /// costs[i][c] plus the best previous-row cost among colors != c. Rather
    /// than scanning all K previous colors for every color (O(K^2) per row),
    /// we only need the previous row's smallest cost and, for the one color
    /// that achieves it, the second-smallest -- both computable in O(K) per
    /// row.
    /// <para>No houses gives 0. Throws <c>ArgumentException</c> when N &gt; 1 and K == 1 (no valid
    /// coloring) or when there are houses but no colors (the Python original fails the same way on an empty
    /// minimum). Totals are accumulated in a long.</para>
    /// <para>Time Complexity: O(N * K)</para>
    /// <para>Space Complexity: O(K) (rolling previous-row costs)</para>
    /// </summary>
    public static long Compute(int[][] costs)
    {
        if (costs.Length == 0)
        {
            return 0;
        }

        int n = costs.Length;
        int k = costs[0].Length;

        if (n > 1 && k == 1)
        {
            throw new ArgumentException("no valid coloring: N > 1 houses but only 1 color available");
        }
        if (k == 0)
        {
            throw new ArgumentException("no colors available");
        }

        long[] prev = new long[k];
        for (int c = 0; c < k; c++)
        {
            prev[c] = costs[0][c];
        }

        for (int i = 1; i < n; i++)
        {
            int min1Idx = 0;
            for (int j = 1; j < k; j++)
            {
                if (prev[j] < prev[min1Idx])
                {
                    min1Idx = j;
                }
            }
            long min1 = prev[min1Idx];
            long min2 = long.MaxValue;
            for (int j = 0; j < k; j++)
            {
                if (j != min1Idx)
                {
                    min2 = Math.Min(min2, prev[j]);
                }
            }

            long[] curr = new long[k];
            for (int color = 0; color < k; color++)
            {
                long baseValue = color == min1Idx ? min2 : min1;
                curr[color] = costs[i][color] + baseValue;
            }
            prev = curr;
        }

        long best = prev[0];
        foreach (long v in prev)
        {
            best = Math.Min(best, v);
        }
        return best;
    }

    /// <summary>Independent oracle: exhaustive search over every valid coloring.</summary>
    internal static long BruteForce(int[][] costs, int house, int lastColor)
    {
        if (house == costs.Length)
        {
            return 0;
        }
        long best = long.MaxValue;
        for (int c = 0; c < costs[house].Length; c++)
        {
            if (c != lastColor)
            {
                best = Math.Min(best, costs[house][c] + BruteForce(costs, house + 1, c));
            }
        }
        return best;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
internal sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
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
            for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
            {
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

    /// <summary>Java's Arrays.deepToString for a matrix: [[1, 2], [3, 4]].</summary>
    private static string DeepFmt(int[][] rows)
    {
        return "[" + string.Join(", ", rows.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    private static int[][] NewMatrix(int n, int k)
    {
        int[][] matrix = new int[n][];
        for (int r = 0; r < n; r++)
        {
            matrix[r] = new int[k];
        }
        return matrix;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][][] inputs =
        {
            new[] { new[] { 17, 2, 17 }, new[] { 16, 16, 5 }, new[] { 14, 3, 19 } },   // 2 + 5 + 3
            new[] { new[] { 5 } },                                                     // single house, single color
            new int[0][],                                                              // no houses
            new[] { new[] { 1, 2 }, new[] { 2, 1 }, new[] { 1, 2 } },                  // 1 + 1 + 1 (alternate colors)
            new[] { new[] { 7, 3 }, new[] { 2, 6 } },                                  // 3 + 2
        };
        long[] expected = { 10, 5, 0, 3, 5 };
        for (int i = 0; i < inputs.Length; i++)
        {
            long result = PaintHouse.Compute(inputs[i]);
            Check(i + 1, result == expected[i], $"{DeepFmt(inputs[i])} | Expected: {expected[i]}, Got: {result}");
        }

        // N > 1, K == 1: no valid coloring exists.
        bool raised = false;
        try
        {
            PaintHouse.Compute(new int[][] { new[] { 5 }, new[] { 5 } });
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(6, raised, "ArgumentException raised for N>1, K=1");

        // Extra: houses but no colors.
        raised = false;
        try
        {
            PaintHouse.Compute(new int[][] { new int[0], new int[0] });
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(7, raised, "ArgumentException raised for houses with zero colors");

        // Extra: seeded random matrices against exhaustive search, and a total beyond the int range.
        JavaRandom rng = new JavaRandom(17);
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            int n = 1 + rng.NextInt(6);
            int k = 2 + rng.NextInt(3);
            int[][] costs = NewMatrix(n, k);
            foreach (int[] row in costs)
            {
                for (int c = 0; c < k; c++)
                {
                    row[c] = rng.NextInt(20);
                }
            }
            if (PaintHouse.Compute(costs) != PaintHouse.BruteForce(costs, 0, -1))
            {
                bad++;
            }
        }
        Check(8, bad == 0, $"500 seeded random matrices match exhaustive search | Bad: {bad}");

        int[][] huge = NewMatrix(4, 2);
        foreach (int[] row in huge)
        {
            Array.Fill(row, int.MaxValue);
        }
        Check(9, PaintHouse.Compute(huge) == 4L * int.MaxValue, "totals beyond the int range are summed as longs");

        return failures > 0 ? 1 : 0;
    }
}
