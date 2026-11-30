/*
 * This problem was asked by Facebook.
 *
 * Given an array of integers, write a function to determine whether the
 * array could become non-decreasing by modifying at most 1 element.
 *
 * For example, given the array [10, 5, 7], you should return true, since
 * we can modify the 10 into a 1 to make the array non-decreasing.
 *
 * Given the array [10, 5, 1], you should return false, since we can't
 * modify any one element to get a non-decreasing array.
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_array_NonDecreasingWithOneChange;

public static class NonDecreasingWithOneChange
{
    /// <summary>
    /// Scan for violations (nums[i] greater than nums[i + 1]). More than one violation means a single edit can't fix
    /// it. On the one violation found, check whether it can be repaired by effectively lowering nums[i] (always
    /// possible, since we can set it to anything, e.g. down to nums[i - 1]) or by effectively raising nums[i + 1] --
    /// that only works if nums[i - 1] is at most nums[i + 1] (otherwise nums[i - 1] would still exceed the raised
    /// nums[i + 1]). If neither repair direction is blocked by the array's edges, one change suffices.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static bool CanBeNonDecreasing(int[] nums)
    {
        int violationIndex = -1;

        for (int i = 0; i < nums.Length - 1; i++)
        {
            if (nums[i] > nums[i + 1])
            {
                if (violationIndex != -1)
                {
                    return false;
                }
                violationIndex = i;
            }
        }

        if (violationIndex == -1)
        {
            return true;
        }

        int v = violationIndex;
        bool canLowerLeft = (v == 0) || (nums[v - 1] <= nums[v + 1]);
        bool canRaiseRight = (v + 2 >= nums.Length) || (nums[v] <= nums[v + 2]);

        return canLowerLeft || canRaiseRight;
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

    private static string Fmt(int[] a)
    {
        return "[" + string.Join(", ", a) + "]";
    }

    private static string B(bool b)
    {
        return b ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 10, 5, 7 },
            new int[] { 10, 5, 1 },
            new int[] { 1, 2, 3 },              // already non-decreasing
            new int[] { },
            new int[] { 1 },
            new int[] { 4, 2, 3 },              // lower the 4 down to <=2
            new int[] { 3, 4, 2, 3 },           // neither lowering the 4 nor raising the 2 repairs both neighbors
            new int[] { 5, 7, 1, 8 },           // raise the 1 up to between 7 and 8
        };
        bool[] expected = { true, false, true, true, true, true, false, true };

        for (int i = 0; i < inputs.Length; i++)
        {
            bool result = NonDecreasingWithOneChange.CanBeNonDecreasing(inputs[i]);
            Check(i + 1, result == expected[i],
                "nums=" + Fmt(inputs[i]) + " | Expected: " + B(expected[i]) + ", Got: " + B(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
