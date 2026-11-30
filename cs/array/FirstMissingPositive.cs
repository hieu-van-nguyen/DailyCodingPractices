/*
 * This problem was asked by Stripe.
 *
 * Given an array of integers, find the first missing positive integer in
 * linear time and constant space. In other words, find the lowest positive
 * integer that does not exist in the array. The array can contain duplicates
 * and negative numbers as well.
 *
 * For example, the input [3, 4, -1, 1] should give 2. The input [1, 2, 0]
 * should give 3.
 *
 * You can modify the input array in-place.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_FirstMissingPositive;

public static class FirstMissingPositive
{
    /**
     * Returns the lowest positive integer that does not occur in the array. The array is rearranged in place.
     *
     * Cyclic-sort / index-placement approach: place each value v (1 &lt;= v &lt;= n) at index v - 1 by
     * swapping in place, then scan for the first index whose value doesn't match index + 1. Uses no auxiliary
     * set/map, so it holds to true O(1) extra space.
     *
     * Time Complexity: O(n)
     * Space Complexity: O(1) (in-place, no extra set/map)
     *
     * (Named Compute because a member may not share its enclosing class's name in C#.)
     */
    public static int Compute(int[] nums)
    {
        int n = nums.Length;

        int i = 0;
        while (i < n)
        {
            int v = nums[i];
            if (v >= 1 && v <= n && nums[v - 1] != v)
            {
                int target = v - 1;
                nums[i] = nums[target];
                nums[target] = v;
            }
            else
            {
                i++;
            }
        }

        for (i = 0; i < n; i++)
        {
            if (nums[i] != i + 1)
            {
                return i + 1;
            }
        }

        return n + 1;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 3, 4, -1, 1 },
            new int[] { 1, 2, 0 },
            new int[] { 1, 2, 3 },
            new int[] { },
            new int[] { -1, -2, -3 },
            new int[] { 1, 1, 2, 2 },          // duplicates
            new int[] { 2, 2, 2, 2 },          // duplicates, missing 1
            new int[] { 7, 8, 9, 11, 12 },
        };
        int[] expected = { 2, 3, 4, 1, 1, 3, 1, 1 };

        for (int i = 0; i < inputs.Length; i++)
        {
            int[] inputCopy = (int[])inputs[i].Clone();
            int result = FirstMissingPositive.Compute(inputCopy);
            Check(i + 1, result == expected[i], "Input: " + Fmt(inputs[i]) + " | Expected: " + expected[i]
                    + ", Got: " + result);
        }

        return failures > 0 ? 1 : 0;
    }
}
