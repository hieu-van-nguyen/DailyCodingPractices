/*
 * This problem was asked by Pinterest.
 *
 * Given an integer list where each number represents the number of hops
 * you can make, determine whether you can reach to the last index starting
 * at index 0.
 *
 * For example, [2, 0, 1, 0] returns True while [1, 1, 0, 1] returns False
 *
 * This problem was asked by Google.
 *
 * You are given an array of nonnegative integers. Let's say you start at
 * the beginning of the array and are trying to advance to the end. You can
 * advance at most, the number of steps that you're currently on. Determine
 * whether you can get to the end of the array.
 *
 * For example, given the array [1, 3, 1, 2, 0, 1], we can go from indices
 * 0 -> 1 -> 3 -> 5, so return true.
 *
 * Given the array [1, 2, 1, 0, 0], we can't reach the end, so return false
 * (Same problem; "at most" is covered because the greedy tracks the
 * farthest reachable index, and any shorter hop lands on a smaller index
 * already counted.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_JumpGame;

public static class JumpGame
{
    /**
     * Greedy: track farthest, the furthest index reachable from any index visited so far. If the scan
     * ever arrives at an index beyond farthest, that index is unreachable (everything before it ran out
     * of hops), so the end is unreachable too. Reaching or passing the last index means success. Arrays of
     * length 0 or 1 are trivially "at the end" and return true.
     *
     * Time Complexity: O(n)
     * Space Complexity: O(1)
     */
    public static bool CanReachEnd(int[] nums)
    {
        if (nums.Length <= 1)
        {
            return true;
        }

        int last = nums.Length - 1;
        long farthest = 0;
        for (int i = 0; i < nums.Length; i++)
        {
            if (i > farthest)
            {
                return false;
            }
            farthest = Math.Max(farthest, (long)i + nums[i]);
            if (farthest >= last)
            {
                return true;
            }
        }
        return false;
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

    // Java prints booleans as true/false; C# would print True/False.
    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 2, 0, 1, 0 },
            new int[] { 1, 1, 0, 1 },
            new int[] { 0 },                // already at the last index
            new int[] { },
            new int[] { 3, 2, 1, 0, 4 },    // every path stalls at the 0
            new int[] { 2, 3, 1, 1, 4 },
            new int[] { 1, 0 },
            new int[] { 0, 1 },             // stuck at index 0
            new int[] { 1, 3, 1, 2, 0, 1 }, // 0 -> 1 -> 3 -> 5
            new int[] { 1, 2, 1, 0, 0 },
        };
        bool[] expected = { true, false, true, true, false, true, true, false, true, false };

        for (int i = 0; i < inputs.Length; i++)
        {
            bool result = JumpGame.CanReachEnd(inputs[i]);
            Check(i + 1, result == expected[i],
                    "nums=" + Fmt(inputs[i]) + " | Expected: " + B(expected[i]) + ", Got: " + B(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
