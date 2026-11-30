/*
 * This problem was asked by Google.
 *
 * Given a list of integers S and a target number k, write a function that
 * returns a subset of S that adds up to k. If such a subset cannot be
 * made, then return null.
 *
 * Integers can appear more than once in the list. You may assume all
 * numbers in the list are positive.
 *
 * For example, given S = [12, 1, 61, 5, 9, 2] and k = 24, return
 * [12, 9, 2, 1] since it sums up to 24.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_backtracking_SubsetSum;

public static class SubsetSum
{
    /// <summary>
    /// Backtracking over "include this element or don't" for each index in turn, pruning as soon as the running
    /// remainder goes negative (valid since every number is positive, so remaining choices can only add more).
    /// Returns the first valid subset found (in input order); any correct subset is acceptable per the problem
    /// statement. Returns null when no subset adds up to k. The empty list is returned when k is 0.
    ///
    /// Time Complexity: O(2^n) worst case, pruned in practice by the remaining-sum check
    /// Space Complexity: O(n) recursion stack / current subset
    /// </summary>
    public static List<int>? Compute(int[] nums, int k)
    {
        List<int> result = new List<int>();
        if (Backtrack(nums, 0, k, result))
        {
            return result;
        }
        return null;
    }

    private static bool Backtrack(int[] nums, int index, long remaining, List<int> result)
    {
        if (remaining == 0)
        {
            return true;
        }
        if (remaining < 0 || index == nums.Length)
        {
            return false;
        }

        result.Add(nums[index]);
        if (Backtrack(nums, index + 1, remaining - nums[index], result))
        {
            return true;
        }
        result.RemoveAt(result.Count - 1);

        return Backtrack(nums, index + 1, remaining, result);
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

    private static string FmtArray(int[] xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    // Java prints a null list as "null" and a list as [a, b, c].
    private static string FmtList(List<int>? xs)
    {
        return xs == null ? "null" : "[" + string.Join(", ", xs) + "]";
    }

    private static bool IsValidSubset(int[] nums, int k, List<int>? result)
    {
        if (result == null)
        {
            return false;
        }
        long sum = 0;
        foreach (int val in result)
        {
            sum += val;
        }
        if (sum != k)
        {
            return false;
        }
        List<int> remaining = new List<int>(nums);
        foreach (int val in result)
        {
            if (!remaining.Remove(val))
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new[] { 12, 1, 61, 5, 9, 2 }, new[] { 1, 2, 3 }, new[] { 5, 5, 5 }, new int[0], new int[0], new[] { 7 },
        };
        int[] targets = { 24, 100, 10, 0, 5, 7 };
        bool[] shouldExist = { true, false, true, true, false, true };
        for (int i = 0; i < inputs.Length; i++)
        {
            List<int>? result = SubsetSum.Compute(inputs[i], targets[i]);
            bool ok = shouldExist[i] ? IsValidSubset(inputs[i], targets[i], result) : result == null;
            Check(i + 1, ok, "nums=" + FmtArray(inputs[i]) + ", k=" + targets[i] + " | Got: " + FmtList(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
