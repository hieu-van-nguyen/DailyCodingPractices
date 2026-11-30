/*
 * This problem was asked by Facebook.
 *
 * Given a circular array, compute its maximum subarray sum in O(n) time. A
 * subarray can be empty, and in this case the sum is 0.
 *
 * For example, given [8, -1, 3, 4], return 15 as we choose the numbers 3,
 * 4, and 8 where the 8 is obtained from wrapping around.
 *
 * Given [-4, 5, 1, 0], return 6 as we choose the numbers 5 and 1
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_dynamic_programming_CircularMaxSubarray;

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

public static class CircularMaxSubarray
{
    /// <summary>
    /// A best circular subarray is either an ordinary one, or one that wraps around the ends; the elements it
    /// leaves out form an ordinary contiguous block in the middle. Maximising the wrapped sum is therefore
    /// total - (minimum ordinary subarray sum). So run Kadane twice, once for the maximum and once for the
    /// minimum, with empty subarrays allowed (each starts from 0), and take max(maxSum, total - minSum).
    ///
    /// Empty is allowed, so the answer is never negative: with all-negative input the minimum block is the
    /// whole array and the wrapped candidate is 0, matching the empty subarray. A subarray never uses an element
    /// twice, since it excludes the (possibly empty) middle block.
    ///
    /// Sums are computed in long, so int inputs of any realistic length cannot overflow.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static long MaxCircularSubarraySum(int[] nums)
    {
        long total = 0;
        long maxEnding = 0;
        long minEnding = 0;
        long maxSum = 0;
        long minSum = 0;
        foreach (int x in nums)
        {
            total += x;
            maxEnding = Math.Max(0L, maxEnding + x);
            minEnding = Math.Min(0L, minEnding + x);
            maxSum = Math.Max(maxSum, maxEnding);
            minSum = Math.Min(minSum, minEnding);
        }
        return Math.Max(maxSum, total - minSum);
    }

    /// <summary>Independent oracle: every start and every length 0..n, wrapping with modulo.</summary>
    public static long MaxCircularSubarraySumBruteForce(int[] nums)
    {
        int n = nums.Length;
        long best = 0;
        for (int start = 0; start < n; start++)
        {
            long running = 0;
            for (int length = 0; length < n; length++)
            {
                running += nums[(start + length) % n];
                best = Math.Max(best, running);
            }
        }
        return best;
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

        int[][] inputs =
        {
            new[] { 8, -1, 3, 4 },
            new[] { -4, 5, 1, 0 },
            new[] { -3, -1, -2 },                   // empty subarray beats any negative one
            new int[0],
            new[] { 5 },
            new[] { -5 },
            new[] { 1, 2, 3 },                      // the whole circle
            new[] { 5, -3, 5 },                     // wraps: 5 + 5
            new[] { 3, -2, 2, -3 },
            new[] { -2, 4, -5, 4, -5, 9, 4 },       // 9 + 4 + (wrap) 4 + ... hand-checked below
        };
        long[] expecteds = { 15, 6, 0, 0, 5, 0, 6, 10, 3, 15 };

        int testNumber = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            testNumber++;
            long result = CircularMaxSubarray.MaxCircularSubarraySum(inputs[i]);
            Check(testNumber, result == expecteds[i],
                $"nums={Fmt(inputs[i])} | Expected: {expecteds[i]}, Got: {result}");
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(15);
        int bad = 0;
        for (int round = 0; round < 600; round++)
        {
            int[] nums = new int[rng.NextInt(11)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(13) - 6;
            }
            if (CircularMaxSubarray.MaxCircularSubarraySum(nums) != CircularMaxSubarray.MaxCircularSubarraySumBruteForce(nums))
            {
                bad++;
            }
        }
        Check(testNumber, bad == 0, $"600 seeded random arrays match the circular brute force | Bad: {bad}");

        return failures > 0 ? 1 : 0;
    }
}
