/*
 * This problem was asked by Yelp.
 *
 * You are given an array of integers, where each element represents the
 * maximum number of steps that can be jumped going forward from that
 * element. Write a function to return the minimum number of jumps you must
 * take in order to get from the start to the end of the array.
 *
 * For example, given [6, 2, 4, 0, 5, 1, 1, 4, 2, 9], you should return 2,
 * as the optimal solution involves jumping from 6 to 5, and then from 5 to 9
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_MinJumpsToEnd;

/// <summary>Exact port of java.util.Random's 48-bit linear congruential generator.</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ Multiplier) & Mask;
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

public static class MinJumpsToEnd
{
    /// <summary>
    /// Greedy, a breadth-first search in disguise. The indices reachable in exactly j jumps form a contiguous
    /// range. Scan once while tracking currentEnd, the last index reachable with the jumps used so far, and
    /// farthest, the furthest index reachable with one more jump from anything seen. On arriving at
    /// currentEnd (and not yet at the last index) one more jump is unavoidable, and the new range ends at
    /// farthest. If the scan reaches an index beyond what any earlier index could reach, the end is
    /// unreachable.
    ///
    /// Returns null (the Python None) when the last index cannot be reached. Arrays of length 0 or 1
    /// need 0 jumps.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int? MinJumps(int[] nums)
    {
        int last = nums.Length - 1;
        if (last <= 0)
        {
            return 0;
        }

        int jumps = 0;
        long currentEnd = 0;
        long farthest = 0;
        for (int i = 0; i < nums.Length; i++)
        {
            if (i > farthest)
            {
                return null;
            }
            farthest = Math.Max(farthest, (long)i + nums[i]);
            if (i == currentEnd && i < last)
            {
                jumps++;
                currentEnd = farthest;
                if (currentEnd >= last)
                {
                    return jumps;
                }
            }
        }
        return currentEnd >= last ? (int?)jumps : null;
    }

    /// <summary>
    /// Independent oracle: dp[i] = fewest jumps to reach index i, relaxing every earlier index. Returns
    /// null when the last index is unreachable.
    /// </summary>
    public static int? MinJumpsDp(int[] nums)
    {
        int n = nums.Length;
        if (n <= 1)
        {
            return 0;
        }
        int unreachable = int.MaxValue;
        int[] best = new int[n];
        Array.Fill(best, unreachable);
        best[0] = 0;
        for (int i = 0; i < n; i++)
        {
            if (best[i] == unreachable)
            {
                continue;
            }
            long limit = Math.Min((long)n, (long)i + nums[i] + 1);
            for (int j = i + 1; j < limit; j++)
            {
                best[j] = Math.Min(best[j], best[i] + 1);
            }
        }
        return best[n - 1] == unreachable ? null : (int?)best[n - 1];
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static string NullStr(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 6, 2, 4, 0, 5, 1, 1, 4, 2, 9 },
            new int[0],
            new int[] { 0 },
            new int[] { 5 },
            new int[] { 1, 1, 1, 1 },
            new int[] { 2, 3, 1, 1, 4 },
            new int[] { 0, 1 },                // stuck at the start
            new int[] { 1, 0, 1 },             // blocked by a zero
            new int[] { 3, 2, 1, 0, 4 },
            new int[] { 10, 0, 0, 0, 0 },      // one big jump
            new int[] { 1, 2, 3, 4, 5 },
        };
        int?[] expected = { 2, 0, 0, 0, 3, 2, null, null, null, 1, 3 };

        int testNumber = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            testNumber++;
            int? result = MinJumpsToEnd.MinJumps(inputs[i]);
            Check(testNumber, result == expected[i],
                $"nums={Fmt(inputs[i])} | Expected: {NullStr(expected[i])}, Got: {NullStr(result)}");
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(64);
        List<string> bad = new List<string>();
        bool sawUnreachable = false;
        bool sawReachable = false;
        for (int round = 0; round < 600; round++)
        {
            int[] nums = new int[rng.NextInt(13)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(5);
            }
            int? result = MinJumpsToEnd.MinJumps(nums);
            if (result == null)
            {
                sawUnreachable = true;
            }
            else
            {
                sawReachable = true;
            }
            if (result != MinJumpsToEnd.MinJumpsDp(nums))
            {
                bad.Add(Fmt(nums));
            }
        }
        bool ok = bad.Count == 0 && sawUnreachable && sawReachable;
        Check(testNumber, ok, "600 seeded random arrays match the O(n^2) DP (reachable and unreachable both occur) | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(2, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
