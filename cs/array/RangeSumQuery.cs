/*
 * This problem was asked by Goldman Sachs.
 *
 * Given a list of numbers L, implement a method sum(i, j) which returns
 * the sum from the sublist L[i:j] (including i, excluding j).
 *
 * For example, given L = [1, 2, 3, 4, 5], sum(1, 3) should return
 * sum([2, 3]), which is 5.
 *
 * You can assume that you can do some pre-processing. sum() should be
 * optimized over the pre-processing step.
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_array_RangeSumQuery;

public static class RangeSumQuery
{
    /// <summary>
    /// Pre-processing builds prefix sums: prefix[k] is the sum of the first k elements (prefix[0] = 0). Then
    /// sum(i, j) = prefix[j] - prefix[i], a constant-time lookup no matter how long the range is.
    ///
    /// Bounds follow Python slice semantics (not exceptions): indices are clamped to [0, L.Length] and an
    /// empty or reversed range sums to 0. The original array is not kept (the prefix sums are a copy of the
    /// information), so later changes to it don't affect results. Sums are longs.
    ///
    /// Time Complexity: O(n) pre-processing, O(1) per sum()
    /// Space Complexity: O(n)
    /// </summary>
    public sealed class RangeSum
    {
        private readonly long[] prefix;

        public RangeSum(int[] values)
        {
            prefix = new long[values.Length + 1];
            for (int k = 0; k < values.Length; k++)
            {
                prefix[k + 1] = prefix[k] + values[k];
            }
        }

        /// <summary>Sum of L[i:j] (including i, excluding j), with i and j clamped to [0, L.Length]; empty/reversed gives 0.</summary>
        public long Sum(int i, int j)
        {
            int n = prefix.Length - 1;
            i = Math.Max(0, Math.Min(i, n));
            j = Math.Max(0, Math.Min(j, n));
            if (i >= j)
            {
                return 0;
            }
            return prefix[j] - prefix[i];
        }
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] values = { 1, 2, 3, 4, 5 };
        RangeSumQuery.RangeSum rs = new RangeSumQuery.RangeSum(values);

        object[][] cases =
        {
            new object[] { 1, 3, 5L, "prompt example sum([2, 3])" },
            new object[] { 0, 5, 15L, "full range" },
            new object[] { 0, 0, 0L, "empty range" },
            new object[] { 2, 2, 0L, "empty range in the middle" },
            new object[] { 4, 5, 5L, "last element" },
            new object[] { 0, 1, 1L, "first element" },
            new object[] { 3, 1, 0L, "reversed range" },
            new object[] { -2, 2, 3L, "negative start clamps to 0, like a slice" },
            new object[] { 3, 99, 9L, "end beyond the list clamps to len(L)" },
        };
        int number = 0;
        foreach (object[] c in cases)
        {
            number++;
            int i = (int)c[0];
            int j = (int)c[1];
            long want = (long)c[2];
            long result = rs.Sum(i, j);
            Check(number, result == want,
                "sum(" + i + ", " + j + ") " + c[3] + " | Expected: " + want + ", Got: " + result);
        }

        number++;
        RangeSumQuery.RangeSum empty = new RangeSumQuery.RangeSum(new int[0]);
        Check(number, empty.Sum(0, 0) == 0 && empty.Sum(0, 5) == 0, "empty list");

        number++;
        RangeSumQuery.RangeSum neg = new RangeSumQuery.RangeSum(new int[] { 5, -3, 2, -8, 4 });
        bool ok = neg.Sum(0, 5) == 0 && neg.Sum(1, 4) == -9 && neg.Sum(3, 4) == -8;
        Check(number, ok, "negative values");

        number++;
        int[] source = { 1, 2, 3 };
        RangeSumQuery.RangeSum snapshotRs = new RangeSumQuery.RangeSum(source);
        source[0] = 100;
        Check(number, snapshotRs.Sum(0, 3) == 6, "later edits to the source list don't change results");

        return failures > 0 ? 1 : 0;
    }
}
