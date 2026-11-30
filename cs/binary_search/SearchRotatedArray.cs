/*
 * This problem was asked by Amazon.
 *
 * An sorted array of integers was rotated an unknown number of times.
 *
 * Given such an array, find the index of the element in the array in
 * faster than linear time. If the element doesn't exist in the array,
 * return null.
 *
 * For example, given the array [13, 18, 25, 2, 8, 10] and the element 8,
 * return 4 (the index of 8 in the array).
 *
 * You can assume all the integers in the array are unique.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_binary_search_SearchRotatedArray;

public static class SearchRotatedArray
{
    /// <summary>
    /// Modified binary search: at each step, at least one half of [lo, mid] / [mid, hi] is guaranteed to be
    /// normally sorted (since the array is just one sorted array rotated once). Check which half is sorted via the
    /// endpoints, then check whether the target falls within that sorted half's range to decide which side to
    /// continue into -- same halving as plain binary search, just with an extra branch to find the sorted half
    /// first.
    ///
    /// Returns the index of the target as an int?, or null if it is not present (including
    /// for an empty array).
    ///
    /// Time Complexity: O(log n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int? SearchRotated(int[] nums, int target)
    {
        int lo = 0;
        int hi = nums.Length - 1;

        while (lo <= hi)
        {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target)
            {
                return mid;
            }

            if (nums[lo] <= nums[mid])          // left half [lo, mid] is sorted
            {
                if (nums[lo] <= target && target < nums[mid])
                {
                    hi = mid - 1;
                }
                else
                {
                    lo = mid + 1;
                }
            }
            else                                // right half [mid, hi] is sorted
            {
                if (nums[mid] < target && target <= nums[hi])
                {
                    lo = mid + 1;
                }
                else
                {
                    hi = mid - 1;
                }
            }
        }

        return null;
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

    /// <summary>Arrays.toString(int[]).</summary>
    private static string Fmt(int[] xs)
    {
        List<string> parts = new List<string>();
        foreach (int x in xs)
        {
            parts.Add(x.ToString(CultureInfo.InvariantCulture));
        }
        return "[" + string.Join(", ", parts) + "]";
    }

    /// <summary>Java's printing of an Integer that may be null.</summary>
    private static string Fmt(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 13, 18, 25, 2, 8, 10 },
            new int[] { 13, 18, 25, 2, 8, 10 },
            new int[] { 13, 18, 25, 2, 8, 10 },
            new int[] { 13, 18, 25, 2, 8, 10 },     // 99: not present
            new int[] { 1, 2, 3, 4, 5 },            // not rotated at all
            new int[] { 1 },                        // single element
            new int[] { },                          // empty array
        };
        int[] targets = { 8, 13, 10, 99, 4, 1, 5 };
        int?[] expecteds = { 4, 0, 5, null, 3, 0, null };

        for (int i = 0; i < inputs.Length; i++)
        {
            int? result = SearchRotatedArray.SearchRotated(inputs[i], targets[i]);
            bool ok = expecteds[i] == result;
            Check(i + 1, ok, "nums=" + Fmt(inputs[i]) + ", target=" + targets[i] + " | Expected: "
                    + Fmt(expecteds[i]) + ", Got: " + Fmt(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
