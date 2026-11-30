/*
 * This problem was asked by Google.
 *
 * You are given an array of length n + 1 whose elements belong to the set
 * {1, 2, ..., n}. By the pigeonhole principle, there must be a duplicate.
 * Find it in linear time and space.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_FindDuplicate;

public static class FindDuplicate
{
    /// <summary>
    /// Returns a duplicated value, or null if no value repeats.
    ///
    /// The prompt allows linear space, so the direct answer is a set: the first element seen twice is a
    /// duplicate. (If several values repeat, this returns the one whose second occurrence comes first.)
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// </summary>
    public static int? Compute(int[] nums)
    {
        HashSet<int> seen = new HashSet<int>();
        foreach (int num in nums)
        {
            if (!seen.Add(num))
            {
                return num;
            }
        }
        return null;
    }

    /// <summary>
    /// Bonus beyond what the prompt requires: O(1) space, without modifying the array. Because every value is
    /// in 1..n and the array has n + 1 slots, treating nums[i] as a "next pointer" from index i gives a
    /// functional graph that must contain a cycle, and the cycle's entry point is a duplicated value (two
    /// different indices point into it). Floyd's tortoise-and-hare finds that entry point.
    ///
    /// The array must be non-empty with every value in 1..n (an IndexOutOfRangeException
    /// is thrown for an empty array or an out-of-range value).
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int FindDuplicateConstantSpace(int[] nums)
    {
        int slow = nums[0];
        int fast = nums[0];
        while (true)
        {
            slow = nums[slow];
            fast = nums[nums[fast]];
            if (slow == fast)
            {
                break;
            }
        }

        slow = nums[0];
        while (slow != fast)
        {
            slow = nums[slow];
            fast = nums[fast];
        }
        return slow;
    }
}

public static class Fmt
{
    public static string Arr(int[] items)
    {
        return "[" + string.Join(", ", items) + "]";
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

    private static int Count(int[] nums, int value)
    {
        int c = 0;
        foreach (int num in nums)
        {
            if (num == value)
            {
                c++;
            }
        }
        return c;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] testCases =
        {
            new int[] { 1, 3, 4, 2, 2 },
            new int[] { 3, 1, 3, 4, 2 },
            new int[] { 1, 1 },
            new int[] { 2, 2, 2, 2, 2 },
            new int[] { 1, 2, 3, 4, 5, 6, 6 },
            new int[] { 4, 3, 1, 4, 2 },
            new int[] { 1, 4, 4, 2, 4 },        // a value repeated more than twice
            new int[] { 2, 1, 2 },
        };

        int testNumber = 0;
        foreach (int[] caseNums in testCases)
        {
            testNumber++;
            int[] snapshot = (int[])caseNums.Clone();
            int? found = FindDuplicate.Compute(caseNums);
            int foundConstant = FindDuplicate.FindDuplicateConstantSpace(caseNums);
            bool ok = found != null && Count(caseNums, found.Value) > 1 && Count(caseNums, foundConstant) > 1
                    && caseNums.SequenceEqual(snapshot);
            Check(testNumber, ok, $"nums={Fmt.Arr(caseNums)} | set: {found}, Floyd: {foundConstant}"
                    + " (each must occur at least twice)");
        }

        testNumber++;
        int[] nums = { 5, 3, 1, 4, 2, 3 };
        int? viaSet = FindDuplicate.Compute(nums);
        Check(testNumber, viaSet != null && viaSet == 3 && FindDuplicate.FindDuplicateConstantSpace(nums) == 3,
                "single duplicate: both methods return 3");

        return failures > 0 ? 1 : 0;
    }
}
