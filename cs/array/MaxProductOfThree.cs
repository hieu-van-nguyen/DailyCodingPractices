/*
 * This problem was asked by Facebook.
 *
 * Given a list of integers, return the largest product that can be made
 * by multiplying any three integers.
 *
 * For example, if the list is [-10, -10, 5, 2], we should return 500,
 * since that's -10 * -10 * 5.
 *
 * You can assume the list has at least three integers.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_array_MaxProductOfThree;

public static class MaxProductOfThree
{
    /// <summary>
    /// The maximum product of three numbers is either the product of the three largest values, or the product of
    /// the two smallest (most negative, so their product is a large positive) values times the single largest
    /// value. Sorting makes both candidates O(1) to read off the ends of the array.
    ///
    /// The input is not modified (a sorted copy is used). The result is a BigInteger because the
    /// product of three ints can exceed a long (Python's int is arbitrary precision). Fewer than three numbers
    /// violates the precondition and throws ArgumentOutOfRangeException (the Python version fails with an
    /// IndexError).
    ///
    /// Time Complexity: O(n log n), dominated by the sort
    /// Space Complexity: O(n) for the sorted copy (O(log n) if sorting in place)
    /// </summary>
    public static BigInteger Compute(int[] nums)
    {
        if (nums.Length < 3)
        {
            throw new ArgumentOutOfRangeException(nameof(nums), "need at least three numbers, got " + nums.Length);
        }
        int[] sorted = (int[])nums.Clone();
        Array.Sort(sorted);
        int n = sorted.Length;
        BigInteger threeLargest = Product(sorted[n - 1], sorted[n - 2], sorted[n - 3]);
        BigInteger twoSmallestAndLargest = Product(sorted[0], sorted[1], sorted[n - 1]);
        return BigInteger.Max(threeLargest, twoSmallestAndLargest);
    }

    private static BigInteger Product(int a, int b, int c)
    {
        return new BigInteger(a) * new BigInteger(b) * new BigInteger(c);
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
            new int[] { -10, -10, 5, 2 },
            new int[] { 1, 2, 3 },
            new int[] { 1, 2, 3, 4 },
            new int[] { -1, -2, -3 },         // all negative -- forced to take the least-negative product
            new int[] { -5, -6, 1, 2, 3 },    // -5 * -6 * 3
            new int[] { 0, 0, 2, 3 },
        };
        long[] expected = { 500, 6, 24, -6, 90, 0 };

        int testNumber = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            testNumber++;
            BigInteger result = MaxProductOfThree.Compute(inputs[i]);
            Check(testNumber, result == new BigInteger(expected[i]),
                $"nums={Fmt(inputs[i])} | Expected: {expected[i]}, Got: {result}");
        }

        // Extra Java-specific checks (not in the Python suite): product larger than a long, and the precondition.
        testNumber++;
        BigInteger huge = MaxProductOfThree.Compute(new int[] { int.MaxValue, int.MaxValue, int.MaxValue });
        BigInteger hugeExpected = BigInteger.Pow(new BigInteger(int.MaxValue), 3);
        Check(testNumber, huge == hugeExpected && huge.GetBitLength() > 63,
            $"products beyond the range of a long are computed exactly | Got: {huge}");

        testNumber++;
        int[] original = { 3, -1, 2, -4 };
        MaxProductOfThree.Compute(original);
        Check(testNumber, original.SequenceEqual(new int[] { 3, -1, 2, -4 }), "the input is not reordered");

        testNumber++;
        try
        {
            MaxProductOfThree.Compute(new int[] { 1, 2 });
            Check(testNumber, false, "fewer than three numbers | Expected: IndexOutOfBoundsException");
        }
        catch (ArgumentOutOfRangeException)
        {
            // IndexOutOfBoundsException -> ArgumentOutOfRangeException in C#
            Check(testNumber, true, "fewer than three numbers raise IndexOutOfBoundsException");
        }

        return failures > 0 ? 1 : 0;
    }
}
