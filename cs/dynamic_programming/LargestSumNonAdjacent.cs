/*
 * This problem was asked by Airbnb.
 *
 * Given a list of integers, write a function that returns the largest sum of
 * non-adjacent numbers. Numbers can be 0 or negative.
 *
 * For example, [2, 4, 6, 2, 5] should return 13, since we pick 2, 6, and 5.
 * [5, 1, 1, 5] should return 10, since we pick 5 and 5.
 *
 * Follow-up: Can you do this in O(N) time and constant space?
 *
 * Design note: picking zero numbers is a valid (empty) selection, so an
 * all-negative input returns 0 rather than the least-negative element.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_dynamic_programming_LargestSumNonAdjacent;

public static class LargestSumNonAdjacent
{
    /// <summary>
    /// Classic "house robber" recurrence, kept to two rolling variables instead of a dp array to satisfy the O(N)
    /// time / O(1) space follow-up:
    /// <list type="bullet">
    /// <item><description>incl = best sum of a selection that ends by taking the current number</description></item>
    /// <item><description>excl = best sum of a selection that skips the current number</description></item>
    /// </list>
    /// Both start at 0, which is what allows the empty selection (and thus a result of 0 for all-negative
    /// inputs). The sums are held in a long, which cannot overflow for int inputs unless the array has more than
    /// about 4 billion elements.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static long Compute(int[] nums)
    {
        long incl = 0;
        long excl = 0;

        foreach (int num in nums)
        {
            long newIncl = excl + num;
            excl = Math.Max(incl, excl);
            incl = newIncl;
        }

        return Math.Max(incl, excl);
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
            new int[] { 2, 4, 6, 2, 5 },
            new int[] { 5, 1, 1, 5 },
            new int[] { },
            new int[] { -1, -2, -3 },           // all negative -> empty selection wins
            new int[] { 0, 0, 0 },
            new int[] { 5 },
            new int[] { 3, -5, 3, -5, 3 },      // negatives force skipping alternates anyway
        };
        long[] expected = { 13, 10, 0, 0, 0, 5, 9 };

        for (int i = 0; i < inputs.Length; i++)
        {
            long result = LargestSumNonAdjacent.Compute(inputs[i]);
            Check(i + 1, result == expected[i], "Input: " + Fmt(inputs[i]) + " | Expected: "
                + expected[i] + ", Got: " + result);
        }

        long big = LargestSumNonAdjacent.Compute(new int[] { int.MaxValue, 0, int.MaxValue });
        long bigExpected = 2L * int.MaxValue;
        Check(inputs.Length + 1, big == bigExpected,
            "sums beyond the int range are exact | Expected: " + bigExpected + ", Got: " + big);

        return failures > 0 ? 1 : 0;
    }
}
