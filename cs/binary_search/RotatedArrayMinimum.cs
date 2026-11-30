/*
 * This problem was asked by Uber.
 *
 * Suppose an array sorted in ascending order is rotated at some pivot
 * unknown to you beforehand. Find the minimum element in O(log N) time. You
 * may assume the array does not contain duplicates.
 *
 * For example, given [5, 7, 10, 3, 4], return 3
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_binary_search_RotatedArrayMinimum;

public static class RotatedArrayMinimum
{
    /// <summary>
    /// Binary search for the rotation point. Compare the middle element with the right end: if nums[mid] &gt;
    /// nums[hi], the drop (and so the minimum) lies strictly to the right of mid; otherwise the minimum is at mid
    /// or to its left, so hi = mid. The range shrinks until lo == hi. Without duplicates the comparison is always
    /// decisive. (With duplicates it would not be, and the worst case degrades to O(n).)
    ///
    /// An array that was not rotated (or rotated by a full turn) returns its first element. An empty array
    /// throws ArgumentException.
    ///
    /// Time Complexity: O(log n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int FindMinimum(int[] nums)
    {
        return FindMinimum(nums.Length, i => nums[i]);
    }

    /// <summary>
    /// Same search over any random-access source: read(i) returns the i-th element of an
    /// array of the given size. It lets the tests count how many elements are read.
    /// </summary>
    public static int FindMinimum(int size, Func<int, int> read)
    {
        if (size == 0)
        {
            throw new ArgumentException("array is empty");
        }
        int lo = 0;
        int hi = size - 1;
        while (lo < hi)
        {
            int mid = lo + (hi - lo) / 2;
            if (read(mid) > read(hi))
            {
                lo = mid + 1;
            }
            else
            {
                hi = mid;
            }
        }
        return read(lo);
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 5, 7, 10, 3, 4 },
            new int[] { 1, 2, 3, 4, 5 },            // not rotated
            new int[] { 2, 1 },
            new int[] { 9 },
            new int[] { 3, 4, 5, 1, 2 },
            new int[] { 4, 5, 6, 7, 0, 1, 2 },
            new int[] { 2, 3, 4, 5, 1 },            // pivot at the very end
            new int[] { 5, 1, 2, 3, 4 },            // pivot right after the first element
            new int[] { -3, -2, -9, -8, -5 },
        };
        int[] expecteds = { 3, 1, 1, 9, 1, 0, 1, 1, -9 };

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            int result = RotatedArrayMinimum.FindMinimum(inputs[i]);
            Check(number, result == expecteds[i], "nums=" + Fmt(inputs[i]) + " | Expected: "
                    + expecteds[i] + ", Got: " + result);
        }

        number++;
        List<string> bad = new List<string>();
        for (int n = 1; n < 40; n++)
        {
            int[] baseValues = new int[n];
            for (int i = 0; i < n; i++)
            {
                baseValues[i] = 10 + 3 * i;
            }
            for (int r = 0; r < n; r++)
            {
                int[] rotated = new int[n];
                for (int i = 0; i < n; i++)
                {
                    rotated[i] = baseValues[(i + r) % n];
                }
                if (RotatedArrayMinimum.FindMinimum(rotated) != baseValues[0])
                {
                    bad.Add(Fmt(rotated));
                }
            }
        }
        Check(number, bad.Count == 0, "every rotation of sorted arrays of length 1..39 | Bad: "
                + (bad.Count == 0 ? "[]" : bad[0]));

        number++;
        // Count element reads through a wrapper to confirm logarithmic behaviour.
        int[] big = new int[1_000_000];
        for (int i = 0; i < 500_000; i++)
        {
            big[i] = 500_000 + i;
            big[500_000 + i] = i;
        }
        int[] reads = { 0 };
        int bigResult = RotatedArrayMinimum.FindMinimum(big.Length, idx =>
        {
            reads[0]++;
            return big[idx];
        });
        Check(number, bigResult == 0 && reads[0] < 100, "1,000,000 elements read in O(log n) | Reads: " + reads[0]);

        number++;
        bool threw = false;
        try
        {
            RotatedArrayMinimum.FindMinimum(new int[0]);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(number, threw, "empty array raises ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
