/*
 * This problem was recently asked by Google.
 *
 * Given a list of numbers and a number k, return whether any two numbers from the list add up to k.
 *
 * For example, given [10, 15, 3, 7] and k of 17, return true since 10 + 7 is 17.
 *
 * Bonus: Can you do this in one pass?
 *
 * (HasTwoSum below is the one-pass version: it checks each number against the set of numbers seen before it.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_TwoSum;

public static class TwoSum
{
    /// <summary>
    /// Checks whether any two numbers (at different positions) in the array sum to k.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// </summary>
    public static bool HasTwoSum(int[] nums, int k)
    {
        HashSet<long> seen = new HashSet<long>();
        foreach (int num in nums)
        {
            if (seen.Contains((long)k - num))
            {
                return true;
            }
            seen.Add((long)num);
        }
        return false;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Addend = 0xBL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + Addend) & Mask;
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

    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] lists =
        {
            new int[] {10, 15, 3, 7}, new int[] {10, 15, 3, 7}, new int[] {1, 2, 3, 9}, new int[] {4, 4},
            new int[] {-1, 5, 10}, new int[0], new int[] {5},
        };
        int[] targets = {17, 19, 8, 8, 4, 10, 5};
        bool[] expected = {true, false, false, true, true, false, false};
        string[] notes =
        {
            "standard case (10 + 7)", "no pair exists", "no pair exists", "duplicate numbers forming the sum",
            "negative numbers", "empty list", "a single element cannot pair with itself",
        };
        int number = 0;
        for (int i = 0; i < lists.Length; i++)
        {
            number++;
            bool result = TwoSum.HasTwoSum(lists[i], targets[i]);
            Check(number, result == expected[i], notes[i] + " | Expected: " + B(expected[i]) + ", Got: " + B(result));
        }

        number++;
        Check(number, TwoSum.HasTwoSum(new int[] {int.MaxValue, int.MaxValue}, -2) == false
                && TwoSum.HasTwoSum(new int[] {int.MaxValue, 1}, int.MinValue) == false
                && TwoSum.HasTwoSum(new int[] {int.MaxValue, int.MaxValue}, int.MaxValue) == false,
                "sums that would overflow an int are compared as longs, so no false positives");

        number++;
        JavaRandom rng = new JavaRandom(560);
        int bad = 0;
        for (int round = 0; round < 3000; round++)
        {
            int[] nums = new int[rng.NextInt(10)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(21) - 10;
            }
            int k = rng.NextInt(31) - 15;
            bool oracle = false;
            for (int i = 0; i < nums.Length && !oracle; i++)
            {
                for (int j = i + 1; j < nums.Length; j++)
                {
                    if (nums[i] + nums[j] == k)
                    {
                        oracle = true;
                        break;
                    }
                }
            }
            if (TwoSum.HasTwoSum(nums, k) != oracle)
            {
                bad++;
            }
        }
        Check(number, bad == 0, "3000 seeded random arrays match the O(n^2) pair check | Mismatches: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
