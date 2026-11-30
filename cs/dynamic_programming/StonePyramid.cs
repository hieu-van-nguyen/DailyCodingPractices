/*
 * This problem was asked by Uber.
 *
 * You have N stones in a row, and would like to create from them a pyramid.
 * This pyramid should be constructed such that the height of each stone
 * increases by one until reaching the tallest stone, after which the heights
 * decrease by one. In addition, the start and end stones of the pyramid
 * should each be one stone high.
 *
 * You can change the height of any stone by paying a cost of 1 unit to lower
 * its height by 1, as many times as necessary. Given this information,
 * determine the lowest cost method to produce this pyramid.
 *
 * For example, given the stones [1, 1, 3, 3, 2, 1], the optimal solution is
 * to pay 2 to create [0, 1, 2, 3, 2, 1].
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_StonePyramid;

public static class StonePyramid
{
    /// <summary>
    /// Reading of the prompt that matches its example: the finished pyramid is a run of consecutive stones with
    /// heights 1, 2, ..., H, ..., 2, 1 (start and end stones one high), and every stone outside the run is lowered
    /// to 0 (the example turns the first stone 1 into 0). A stone can only be lowered, so the stone at distance j
    /// from the peak needs height at least H - j. The pyramid of peak height H uses exactly H^2 units of height, so
    /// the cost is sum(stones) - H^2 and the task is to find the largest feasible H.
    ///
    /// Two sweeps find it. <c>rise[i]</c> is the tallest ascending staircase 1, 2, ... that can end at stone i:
    /// rise[i] = min(stones[i], rise[i-1] + 1) (starting from rise[-1] = 0). <c>fall[i]</c> is the same from the
    /// right. A pyramid of height H peaks at stone i exactly when both are at least H, so H = max over i of
    /// min(rise[i], fall[i]).
    ///
    /// Stone heights must be non-negative ints (ArgumentException otherwise; a null array is rejected
    /// too). With no positive stone nothing needs paying: the answer is 0. The cost is returned as a long, so
    /// sums of many tall stones cannot overflow.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// </summary>
    public static long MinPyramidCost(int[]? stones)
    {
        if (stones == null)
        {
            throw new ArgumentException("stones must not be null");
        }
        foreach (int s in stones)
        {
            if (s < 0)
            {
                throw new ArgumentException("stone heights must be non-negative integers");
            }
        }
        int[][] sweepPair = Sweeps(stones);
        int peak = 0;
        long sum = 0;
        for (int i = 0; i < stones.Length; i++)
        {
            peak = Math.Max(peak, Math.Min(sweepPair[0][i], sweepPair[1][i]));
            sum += stones[i];
        }
        return sum - (long)peak * peak;
    }

    /// <summary>{rise, fall} staircases described above.</summary>
    private static int[][] Sweeps(int[] stones)
    {
        int n = stones.Length;
        int[] rise = new int[n];
        for (int i = 0; i < n; i++)
        {
            rise[i] = Math.Min(stones[i], (i > 0 ? rise[i - 1] : 0) + 1);
        }
        int[] fall = new int[n];
        for (int i = n - 1; i >= 0; i--)
        {
            fall[i] = Math.Min(stones[i], (i + 1 < n ? fall[i + 1] : 0) + 1);
        }
        return new int[][] { rise, fall };
    }

    /// <summary>The final heights for the best pyramid (the leftmost optimal one), as in the prompt's [0, 1, 2, 3, 2, 1].</summary>
    public static int[] PyramidTarget(int[] stones)
    {
        int n = stones.Length;
        int[][] sweepPair = Sweeps(stones);
        int best = 0;
        int peakIndex = -1;
        for (int i = 0; i < n; i++)
        {
            int height = Math.Min(sweepPair[0][i], sweepPair[1][i]);
            if (height > best)
            {
                best = height;
                peakIndex = i;
            }
        }
        int[] target = new int[n];
        if (peakIndex >= 0)
        {
            for (int j = -(best - 1); j < best; j++)
            {
                target[peakIndex + j] = best - Math.Abs(j);
            }
        }
        return target;
    }

    /// <summary>
    /// Independent oracle for small inputs: enumerate EVERY way of lowering the stones, keep the results that
    /// really are a pyramid (or all zeros), and take the cheapest.
    /// </summary>
    public static long MinPyramidCostBruteForce(int[] stones)
    {
        long total = 0;
        foreach (int s in stones)
        {
            total += s;
        }
        long[] best = { -1 };
        Enumerate(stones, new int[stones.Length], 0, total, best);
        return best[0];
    }

    private static void Enumerate(int[] stones, int[] heights, int index, long total, long[] best)
    {
        if (index == stones.Length)
        {
            if (IsPyramid(heights))
            {
                long kept = 0;
                foreach (int h in heights)
                {
                    kept += h;
                }
                long cost = total - kept;
                best[0] = best[0] < 0 ? cost : Math.Min(best[0], cost);
            }
            return;
        }
        for (int h = 0; h <= stones[index]; h++)
        {
            heights[index] = h;
            Enumerate(stones, heights, index + 1, total, best);
        }
    }

    private static bool IsPyramid(int[] heights)
    {
        List<int> nonzero = new List<int>();
        for (int i = 0; i < heights.Length; i++)
        {
            if (heights[i] != 0)
            {
                nonzero.Add(i);
            }
        }
        if (nonzero.Count == 0)
        {
            return true;
        }
        int first = nonzero[0];
        if (nonzero[nonzero.Count - 1] - first + 1 != nonzero.Count)
        {
            return false;                                          // the non-zero stones must be contiguous
        }
        int peak = 0;
        foreach (int idx in nonzero)
        {
            peak = Math.Max(peak, heights[idx]);
        }
        if (nonzero.Count != 2 * peak - 1)
        {
            return false;
        }
        for (int k = 0; k < nonzero.Count; k++)
        {
            if (heights[first + k] != peak - Math.Abs(k - (peak - 1)))
            {
                return false;                                      // exactly 1, 2, .., peak, .., 2, 1
            }
        }
        return true;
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

    // Java's Arrays.toString / List.toString: [1, 2, 3] (null prints as "null").
    internal static string Fmt<T>(IEnumerable<T>? xs)
    {
        return xs == null ? "null" : "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long prompt = StonePyramid.MinPyramidCost(new[] { 1, 1, 3, 3, 2, 1 });
        Check(1, prompt == 2, "prompt example | Expected: 2, Got: " + prompt);

        int[] shape = StonePyramid.PyramidTarget(new[] { 1, 1, 3, 3, 2, 1 });
        Check(2, shape.SequenceEqual(new[] { 0, 1, 2, 3, 2, 1 }),
            "the prompt's final shape | Expected: [0, 1, 2, 3, 2, 1], Got: " + Fmt(shape));

        int[][] stonesCases =
        {
            new int[0],
            new[] { 0, 0, 0 },
            new[] { 1 },
            new[] { 5 },                        // lower one stone to height 1
            new[] { 1, 2, 1 },                  // already a pyramid
            new[] { 1, 2, 3, 2, 1 },
            new[] { 3, 3, 3 },                  // best is 1, 2, 1: 4 of the 9 units are kept
            new[] { 1, 1, 1, 1 },               // H = 1: only a single stone of height 1 survives
            new[] { 4, 4, 4, 4, 4 },            // best is 1,2,3,2,1 = 9 units of 20
            new[] { 1, 5, 1 },                  // lower the 5 to 2: the pyramid 1, 2, 1
            new[] { 2, 2 },                     // 1, 2 is not a pyramid (it must come back down): one stone of height 1
        };
        long[] expecteds = { 0, 0, 0, 4, 0, 0, 5, 3, 11, 3, 3 };
        int number = 2;
        for (int i = 0; i < stonesCases.Length; i++)
        {
            number++;
            int[] stones = stonesCases[i];
            long result = StonePyramid.MinPyramidCost(stones);
            int maxStone = 0;
            foreach (int s in stones)
            {
                maxStone = Math.Max(maxStone, s);
            }
            long? oracle = stones.Length <= 5 && maxStone <= 5
                ? StonePyramid.MinPyramidCostBruteForce(stones)
                : (long?)null;
            bool ok = result == expecteds[i] && (oracle == null || oracle == expecteds[i]);
            string oracleText = oracle.HasValue ? oracle.Value.ToString(CultureInfo.InvariantCulture) : "null";
            Check(number, ok, "stones=" + Fmt(stones) + " | Expected: " + expecteds[i] + ", Got: "
                + result + ", brute force: " + oracleText);
        }

        number++;
        // The Python cases 1.5 and "a" (non-integers) cannot be expressed with int[]; extremes and null stand in.
        List<int[]?> invalid = new List<int[]?> { new[] { -1, 2 }, new[] { int.MinValue }, null };
        List<string> errors = new List<string>();
        foreach (int[]? badInput in invalid)
        {
            try
            {
                StonePyramid.MinPyramidCost(badInput);
                errors.Add(Fmt(badInput));
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, errors.Count == 0,
            "negative heights and a null array raise IllegalArgumentException | Accepted: " + Fmt(errors));

        number++;
        JavaRandom rng = new JavaRandom(113);
        List<string> badRows = new List<string>();
        for (int round = 0; round < 600; round++)
        {
            int[] stones = new int[rng.NextInt(7)];
            for (int i = 0; i < stones.Length; i++)
            {
                stones[i] = rng.NextInt(5);
            }
            int[] target = StonePyramid.PyramidTarget(stones);
            long cost = StonePyramid.MinPyramidCost(stones);
            long targetSum = 0;
            bool legal = true;
            long stoneSum = 0;
            for (int i = 0; i < stones.Length; i++)
            {
                targetSum += target[i];
                stoneSum += stones[i];
                legal &= target[i] <= stones[i];
            }
            if (cost != StonePyramid.MinPyramidCostBruteForce(stones) || stoneSum - targetSum != cost || !legal)
            {
                badRows.Add(Fmt(stones));
            }
        }
        Check(number, badRows.Count == 0, "600 seeded random rows match exhaustive search, and the target shape is a "
            + "legal lowering with that cost | Bad: " + Fmt(badRows.GetRange(0, Math.Min(2, badRows.Count))));

        number++;
        int[] big = new int[200_001];
        Array.Fill(big, 1_000_000);
        Check(number, StonePyramid.MinPyramidCost(big) == 200_001L * 1_000_000L - 100_001L * 100_001L,
            "200001 tall stones: the pyramid peaks at 100001, so the cost is sum - 100001^2");

        return failures > 0 ? 1 : 0;
    }
}
