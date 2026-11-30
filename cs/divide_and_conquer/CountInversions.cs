/*
 * This problem was asked by Google.
 *
 * We can determine how "out of order" an array A is by counting the number
 * of inversions it has. Two elements A[i] and A[j] form an inversion if
 * A[i] > A[j] but i < j. That is, a smaller element appears after a larger
 * element.
 *
 * Given an array, count the number of inversions it has. Do this faster
 * than O(N^2) time.
 *
 * You may assume each element in the array is distinct.
 *
 * For example, a sorted list has zero inversions. The array
 * [2, 4, 1, 3, 5] has three inversions: (2, 1), (4, 1), and (4, 3). The
 * array [5, 4, 3, 2, 1] has ten inversions: every distinct pair forms an
 * inversion.
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_divide_and_conquer_CountInversions;

/// <summary>Exact port of java.util.Random's 48-bit LCG (only the methods used here).</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
        return (int)(seed >>> (48 - bits));
    }

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }
}

public static class CountInversions
{
    /// <summary>
    /// Modified merge sort: sorting the array is unavoidable already takes O(n log n), and every inversion is a pair
    /// that gets "fixed" by some merge step. Whenever the merge takes an element from the right half before the left
    /// half is exhausted, that right-half element is smaller than every remaining left-half element, so it
    /// contributes one inversion per remaining left-half element. The input array is not modified. The count is a
    /// long (up to n(n-1)/2 pairs). Equal elements are not counted as inversions.
    /// <para>Time Complexity: O(n log n)</para>
    /// <para>Space Complexity: O(n)</para>
    /// </summary>
    /// <remarks>Named Compute (not CountInversions) because a member may not share its enclosing type's name (CS0542).</remarks>
    public static long Compute(int[] arr)
    {
        int[] work = (int[])arr.Clone();
        int[] buffer = new int[arr.Length];
        return SortAndCount(work, buffer, 0, work.Length);
    }

    private static long SortAndCount(int[] a, int[] buffer, int lo, int hi)
    {
        if (hi - lo <= 1)
        {
            return 0;
        }
        int mid = (lo + hi) >>> 1;
        long total = SortAndCount(a, buffer, lo, mid) + SortAndCount(a, buffer, mid, hi);
        int i = lo;
        int j = mid;
        int k = lo;
        while (i < mid && j < hi)
        {
            if (a[i] <= a[j])
            {
                buffer[k++] = a[i++];
            }
            else
            {
                buffer[k++] = a[j++];
                total += mid - i;
            }
        }
        while (i < mid)
        {
            buffer[k++] = a[i++];
        }
        while (j < hi)
        {
            buffer[k++] = a[j++];
        }
        Array.Copy(buffer, lo, a, lo, hi - lo);
        return total;
    }

    /// <summary>Independent O(n^2) oracle used only to cross-check small inputs.</summary>
    public static long CountInversionsByBruteForce(int[] arr)
    {
        long count = 0;
        for (int i = 0; i < arr.Length; i++)
        {
            for (int j = i + 1; j < arr.Length; j++)
            {
                if (arr[i] > arr[j])
                {
                    count++;
                }
            }
        }
        return count;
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

    private static string Fmt(int[] values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new[] { 2, 4, 1, 3, 5 }, new[] { 5, 4, 3, 2, 1 }, new[] { 1, 2, 3, 4, 5 }, new int[0], new[] { 1 }, new[] { 2, 1 },
        };
        long[] expecteds = { 3, 10, 0, 0, 0, 1 };
        int number = 0;
        for (int idx = 0; idx < inputs.Length; idx++)
        {
            number++;
            long result = CountInversions.Compute(inputs[idx]);
            Check(number, result == expecteds[idx], $"Input: {Fmt(inputs[idx])} | Expected: {expecteds[idx]}, Got: {result}");
        }

        number++;
        int[] original = { 9, 3, 7, 1 };
        int[] snapshot = (int[])original.Clone();
        CountInversions.Compute(original);
        Check(number, System.Linq.Enumerable.SequenceEqual(original, snapshot), "the input array is not reordered");

        number++;
        JavaRandom rng = new JavaRandom(77);
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            int[] arr = new int[rng.NextInt(30)];
            for (int idx = 0; idx < arr.Length; idx++)
            {
                arr[idx] = rng.NextInt(41) - 20;
            }
            if (CountInversions.Compute(arr) != CountInversions.CountInversionsByBruteForce(arr))
            {
                bad++;
            }
        }
        Check(number, bad == 0, $"500 seeded random arrays match the O(n^2) oracle | Mismatches: {bad}");

        number++;
        int n = 200_000;
        int[] reversed = new int[n];
        for (int idx = 0; idx < n; idx++)
        {
            reversed[idx] = n - idx;
        }
        long pairs = (long)n * (n - 1) / 2;
        Check(number, CountInversions.Compute(reversed) == pairs, $"200000 reversed elements have n(n-1)/2 = {pairs} inversions (needs a long)");

        return failures > 0 ? 1 : 0;
    }
}
