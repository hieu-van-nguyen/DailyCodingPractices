/*
 * This problem was asked by Facebook.
 *
 * Given a multiset of integers, return whether it can be partitioned into
 * two subsets whose sums are the same.
 *
 * For example, given the multiset {15, 5, 20, 10, 35, 15, 10}, it would
 * return true, since we can split it up into {15, 5, 10, 15, 10} and
 * {20, 35}, which both add up to 55.
 *
 * Given the multiset {15, 5, 20, 10, 35}, it would return false, since we
 * can't split it up into two subsets that add up to the same sum.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_dynamic_programming_PartitionEqualSubsetSum;

public static class PartitionEqualSubsetSum
{
    /// <summary>
    /// An odd total can never be split into two equal halves, so bail out
    /// immediately. Otherwise this reduces to subset-sum: can some subset
    /// of nums add up to exactly total / 2? (The complement subset then
    /// automatically sums to the other half.) <c>reachable</c> tracks every sum
    /// achievable using the elements processed so far; each number is applied to a
    /// snapshot of the set, which keeps it from being counted more than once per
    /// pass (0/1 knapsack style). Sums are held in longs.
    /// <para>Time Complexity: O(n * total_sum)</para>
    /// <para>Space Complexity: O(total_sum)</para>
    /// </summary>
    public static bool CanPartition(int[] nums)
    {
        long total = 0;
        foreach (int num in nums)
        {
            total += num;
        }
        if (total % 2 != 0)
        {
            return false;
        }

        long target = total / 2;
        HashSet<long> reachable = new HashSet<long>();
        reachable.Add(0L);
        foreach (int num in nums)
        {
            foreach (long existing in new List<long>(reachable))
            {
                long newSum = existing + num;
                if (newSum == target)
                {
                    return true;
                }
                if (newSum < target)
                {
                    reachable.Add(newSum);
                }
            }
        }

        return reachable.Contains(target);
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

    /// <summary>Java prints booleans as true/false.</summary>
    private static string JBool(bool value)
    {
        return value ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new[] { 15, 5, 20, 10, 35, 15, 10 },
            new[] { 15, 5, 20, 10, 35 },      // odd total (85) -- can't split evenly
            new[] { 1, 1 },
            new[] { 1 },
            new int[0],                       // two empty subsets, both sum to 0
            new[] { 1, 5, 11, 5 },            // {11} and {5, 5, 1}, both sum to 11
            new[] { 1, 2, 3, 5 },             // total=11, odd -- can't split evenly
        };
        bool[] expected = { true, false, true, false, true, true, false };

        for (int i = 0; i < inputs.Length; i++)
        {
            bool result = PartitionEqualSubsetSum.CanPartition(inputs[i]);
            Check(i + 1, result == expected[i], $"nums={Fmt(inputs[i])} | Expected: {JBool(expected[i])}, Got: {JBool(result)}");
        }

        return failures > 0 ? 1 : 0;
    }
}
