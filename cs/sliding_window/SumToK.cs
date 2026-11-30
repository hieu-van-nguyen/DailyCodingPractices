/*
 * This problem was asked by Lyft.
 *
 * Given a list of integers and a number K, return which contiguous elements of
 * the list sum to K.
 *
 * For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return
 * [2, 3, 4], since 2 + 3 + 4 = 9
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_sliding_window_SumToK;

internal sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return unchecked((int)(seed >>> (48 - bits)));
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
            return (int)((bound * (long)r) >> 31);
        }
        int u = r;
        r = u % bound;
        while (unchecked(u - r + m) < 0)
        {
            u = Next(31);
            r = u % bound;
        }
        return r;
    }
}

public static class SumToK
{
    /// <summary>
    /// Prefix sums with a hash map. Let prefix[i] be the sum of the first i elements. The slice arr[a..b) sums to
    /// k exactly when prefix[b] - prefix[a] = k, i.e. when the prefix sum k smaller than the current one was seen
    /// earlier. Scan once, remembering the FIRST position where each prefix sum occurred, and at each element look
    /// up (current prefix - k). Unlike a shrinking sliding window, this stays correct when the list contains
    /// negative numbers or zeros, where "the sum is too big, so move the left edge" is not a valid argument.
    ///
    /// Returns the slice (a new array) that ends earliest, and among slices ending at the same place the
    /// longest one; null if no non-empty contiguous run sums to k. Prefix sums are kept in a long, so they cannot
    /// overflow for arrays of up to about 2^31 ints.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// </summary>
    public static int[]? FindContiguousSum(int[] arr, long k)
    {
        Dictionary<long, int> firstSeen = new Dictionary<long, int>();
        firstSeen[0L] = 0;
        long total = 0;
        for (int end = 1; end <= arr.Length; end++)
        {
            total += arr[end - 1];
            if (firstSeen.TryGetValue(total - k, out int start))
            {
                return CopyOfRange(arr, start, end);
            }
            firstSeen.TryAdd(total, end);
        }
        return null;
    }

    // Java's Arrays.copyOfRange (in range here).
    internal static int[] CopyOfRange(int[] source, int from, int to)
    {
        int[] copy = new int[to - from];
        Array.Copy(source, from, copy, 0, to - from);
        return copy;
    }

    /// <summary>Independent oracle: whether any non-empty slice sums to k.</summary>
    public static bool FindContiguousSumByBruteForce(int[] arr, long k)
    {
        for (int a = 0; a < arr.Length; a++)
        {
            long sum = 0;
            for (int b = a; b < arr.Length; b++)
            {
                sum += arr[b];
                if (sum == k)
                {
                    return true;
                }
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

    private static long Sum(int[] values)
    {
        long total = 0;
        foreach (int v in values)
        {
            total += v;
        }
        return total;
    }

    // Java's Arrays.toString (prints "null" for a null array).
    private static string FmtArray(int[]? values)
    {
        return values == null ? "null" : "[" + string.Join(", ", values) + "]";
    }

    // Java's Arrays.equals (two nulls are equal).
    private static bool ArraysEqual(int[]? a, int[]? b)
    {
        if (a == null || b == null)
        {
            return a == null && b == null;
        }
        return a.SequenceEqual(b);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] lists =
        {
            new int[] { 1, 2, 3, 4, 5 },        // prompt example
            new int[] { 10, 2, -2, -20, 10 },   // negatives: this slice ends before [-20, 10] does
            new int[] { 1, 4, 20, 3, 10, 5 },
            new int[] { 1, 2, 3 },
            new int[] { 5 },
            new int[0],
            new int[] { 0, 0 },                 // zeros: earliest-ending slice
            new int[] { 3, -3, 4 },             // the longest slice ending at the same place
            new int[] { -1, -2, -3 },
            new int[] { 1, -1, 1, -1 },
        };
        long[] ks = { 9, -10, 33, 10, 5, 0, 0, 4, -5, 0 };
        int[]?[] expecteds =
        {
            new int[] { 2, 3, 4 }, new int[] { 10, 2, -2, -20 }, new int[] { 20, 3, 10 }, null, new int[] { 5 }, null,
            new int[] { 0 }, new int[] { 3, -3, 4 }, new int[] { -2, -3 }, new int[] { 1, -1 },
        };
        int number = 0;
        for (int i = 0; i < lists.Length; i++)
        {
            number++;
            int[]? result = SumToK.FindContiguousSum(lists[i], ks[i]);
            bool valid = result == null || (Sum(result) == ks[i] && result.Length > 0);
            Check(number, ArraysEqual(result, expecteds[i]) && valid, "list=" + FmtArray(lists[i]) + ", K="
                    + ks[i] + " | Expected: " + FmtArray(expecteds[i]) + ", Got: " + FmtArray(result));
        }

        number++;
        JavaRandom rng = new JavaRandom(513);
        List<string> bad = new List<string>();
        int found = 0;
        for (int round = 0; round < 3000; round++)
        {
            int[] arr = new int[rng.NextInt(13)];
            for (int i = 0; i < arr.Length; i++)
            {
                arr[i] = rng.NextInt(13) - 6;
            }
            long k = rng.NextInt(25) - 12;
            int[]? result = SumToK.FindContiguousSum(arr, k);
            bool exists = SumToK.FindContiguousSumByBruteForce(arr, k);
            if (result != null)
            {
                found++;
            }
            bool contiguous = result == null;
            if (result != null)
            {
                for (int a = 0; a + result.Length <= arr.Length && !contiguous; a++)
                {
                    contiguous = ArraysEqual(SumToK.CopyOfRange(arr, a, a + result.Length), result);
                }
            }
            if ((result != null) != exists
                    || (result != null && (Sum(result) != k || result.Length == 0 || !contiguous)))
            {
                bad.Add(FmtArray(arr) + " K=" + k);
            }
        }
        Check(number, bad.Count == 0 && found > 300, "3000 seeded random lists with negatives (" + found
                + " with an answer): found exactly when a slice sums to K, and the slice is real, contiguous and sums "
                + "to K | Bad: " + "[" + string.Join(", ", bad.GetRange(0, Math.Min(2, bad.Count))) + "]");

        number++;
        int n = 200_000;
        int[] ascending = new int[n];
        for (int i = 0; i < n; i++)
        {
            ascending[i] = i + 1;
        }
        int[]? finalResult = SumToK.FindContiguousSum(ascending, (long)n * (n + 1) / 2);
        Check(number, finalResult != null && finalResult.Length == n, n + " elements in one pass");

        return failures > 0 ? 1 : 0;
    }
}
