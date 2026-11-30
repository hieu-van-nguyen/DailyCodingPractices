/*
 * This problem was asked by Uber.
 *
 * Given an array of integers, return a new array such that each element at
 * index i of the new array is the product of all the numbers in the original
 * array except the one at i.
 *
 * For example, if our input was [1, 2, 3, 4, 5], the expected output would be
 * [120, 60, 40, 30, 24]. If our input was [3, 2, 1], the expected output
 * would be [2, 3, 6].
 *
 * Follow-up: what if you can't use division?
 */

#nullable enable
using System;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_array_ProductExceptSelf;

public static class ProductExceptSelf
{
    /// <summary>
    /// No-division solution (the follow-up): for each index, the answer is the product of everything to its left times
    /// the product of everything to its right. Build a prefix-product pass and a suffix-product pass and combine them.
    ///
    /// Values are longs. Python integers never overflow, so the products are computed exactly with BigInteger and
    /// each answer is converted back with an exact conversion: an answer that does not fit in a long throws
    /// OverflowException (an ArithmeticException) instead of silently wrapping (an intermediate product that is too
    /// big does not matter when the final answer, for example one multiplied by a zero, fits).
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1) extra (output array not counted)
    /// </summary>
    public static long[] Compute(long[] nums)
    {
        int n = nums.Length;
        BigInteger[] result = new BigInteger[n];

        BigInteger prefix = BigInteger.One;
        for (int i = 0; i < n; i++)
        {
            result[i] = prefix;
            prefix = prefix * new BigInteger(nums[i]);
        }

        BigInteger suffix = BigInteger.One;
        for (int i = n - 1; i >= 0; i--)
        {
            result[i] = result[i] * suffix;
            suffix = suffix * new BigInteger(nums[i]);
        }

        long[] answer = new long[n];
        for (int i = 0; i < n; i++)
        {
            answer[i] = LongValueExact(result[i]);
        }
        return answer;
    }

    private static long LongValueExact(BigInteger value)
    {
        if (value < new BigInteger(long.MinValue) || value > new BigInteger(long.MaxValue))
        {
            throw new OverflowException("BigInteger out of long range");
        }
        return (long)value;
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

    private static string Fmt(long[] a)
    {
        return "[" + string.Join(", ", a) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] inputs =
        {
            new long[] { 1, 2, 3, 4, 5 },
            new long[] { 3, 2, 1 },
            new long[] { 1, 1 },
            new long[] { 0, 4, 3 },              // single zero
            new long[] { 0, 4, 0 },              // two zeros
            new long[] { -1, 2, -3 },            // negative numbers
        };
        long[][] expected =
        {
            new long[] { 120, 60, 40, 30, 24 },
            new long[] { 2, 3, 6 },
            new long[] { 1, 1 },
            new long[] { 12, 0, 0 },
            new long[] { 0, 0, 0 },
            new long[] { -6, 3, -2 },
        };

        for (int i = 0; i < inputs.Length; i++)
        {
            long[] result = ProductExceptSelf.Compute(inputs[i]);
            Check(i + 1, result.SequenceEqual(expected[i]), "Input: " + Fmt(inputs[i]) + " | Expected: "
                + Fmt(expected[i]) + ", Got: " + Fmt(result));
        }

        int number = inputs.Length + 1;
        long big = 1L << 40;
        bool threw = false;
        try
        {
            ProductExceptSelf.Compute(new long[] { big, big, 3 });
        }
        catch (ArithmeticException)
        {
            threw = true;
        }
        Check(number++, threw, "an answer beyond the long range throws ArithmeticException instead of wrapping around");

        Check(number++, ProductExceptSelf.Compute(new long[] { big, big, 5, 0, 0 }).SequenceEqual(new long[] { 0, 0, 0, 0, 0 }),
            "two zeros make every answer 0 even though intermediate products exceed the long range (exact BigInteger arithmetic)");

        long[] large = { 1L << 20, 1L << 20, 1L << 20 };
        Check(number++, ProductExceptSelf.Compute(large).SequenceEqual(new long[] { 1L << 40, 1L << 40, 1L << 40 }),
            "large but representable answers are exact");

        return failures > 0 ? 1 : 0;
    }
}
