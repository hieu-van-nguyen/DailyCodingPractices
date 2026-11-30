/*
 * This problem was asked by Apple.
 *
 * A fixed point in an array is an element whose value is equal to its index.
 *
 * Given a sorted array of distinct elements, return a fixed point, if one
 * exists. Otherwise, return False.
 *
 * For example, given [-6, 0, 2, 40], you should return 2. Given [1, 5, 7, 8],
 * you should return False
 *
 * This problem was asked by Amazon.
 *
 * Given a sorted array arr of distinct integers, return the lowest index i for which arr[i] == i. Return null if there is no such index.
 *
 * For example, given the array [-5, -3, 2, 3], return 2 since arr[2] == 2. Even though arr[3] == 3, we return 2 since it's the lowest index.
 *
 * (In C#, "False" in the first prompt is returned as null by FindFixedPoint, the same as the second prompt.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_binary_search_FixedPoint;

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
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

public static class FixedPoint
{
    /// <summary>
    /// Binary search on a[i] - i. For a sorted array of DISTINCT INTEGERS the neighbours differ by at least 1, so
    /// a[i+1] - (i+1) &gt;= a[i] - i: the difference never decreases. A fixed point is where it equals 0, so:
    /// a[mid] - mid &lt; 0 (a[mid] &lt; mid): every fixed point is to the right;
    /// a[mid] - mid &gt; 0: every fixed point is to the left;
    /// equal: found.
    /// Since the difference is non-decreasing the zeros, if any, form one contiguous run (e.g. [0, 1, 2] is all
    /// fixed points); any one of them is a valid answer, and this returns whichever the search hits first.
    ///
    /// Returns the fixed point's value (which equals its index), or null where the prompt says False.
    /// A fixed point at index 0 is returned as 0, so callers must compare with == null, not by
    /// truthiness.
    ///
    /// Time Complexity: O(log n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int? FindFixedPoint(int[] sortedDistinct)
    {
        int low = 0;
        int high = sortedDistinct.Length - 1;
        while (low <= high)
        {
            int mid = low + (high - low) / 2;
            int value = sortedDistinct[mid];
            if (value == mid)
            {
                return mid;
            }
            if (value < mid)
            {
                low = mid + 1;
            }
            else
            {
                high = mid - 1;
            }
        }
        return null;
    }

    /// <summary>Independent oracle: every index whose value equals it.</summary>
    public static List<int> FindFixedPointsLinear(int[] values)
    {
        List<int> result = new List<int>();
        for (int i = 0; i < values.Length; i++)
        {
            if (values[i] == i)
            {
                result.Add(i);
            }
        }
        return result;
    }

    /// <summary>
    /// The same monotone difference a[i] - i, but now searching for the LOWEST index where it is 0. Because the
    /// difference never decreases, the first index with a[i] - i &gt;= 0 is the only candidate: if its difference
    /// is 0 it is the lowest fixed point, and if it is above 0 then every later index is above 0 too, so there is
    /// none. A leftmost binary search finds that index.
    ///
    /// Returns the index (which equals the value there) or null. Index 0 is a valid answer, so compare
    /// with == null.
    ///
    /// Time Complexity: O(log n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int? FindLowestFixedPoint(int[] sortedDistinct)
    {
        int low = 0;
        int high = sortedDistinct.Length;
        while (low < high)
        {
            int mid = low + (high - low) / 2;
            if ((long)sortedDistinct[mid] - mid >= 0)
            {
                high = mid;
            }
            else
            {
                low = mid + 1;
            }
        }
        if (low < sortedDistinct.Length && sortedDistinct[low] == low)
        {
            return low;
        }
        return null;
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

    private static string Fmt(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    /// <summary>Sorted distinct random sample of the given size from [from, to), like Python's sorted(rng.sample(range)).</summary>
    private static int[] SortedSample(JavaRandom rng, int from, int to, int size)
    {
        List<int> pool = new List<int>();
        for (int v = from; v < to; v++)
        {
            pool.Add(v);
        }
        // Collections.shuffle(pool, rng)
        for (int i = pool.Count; i > 1; i--)
        {
            int j = rng.NextInt(i);
            int tmp = pool[i - 1];
            pool[i - 1] = pool[j];
            pool[j] = tmp;
        }
        int[] sample = new int[size];
        for (int i = 0; i < size; i++)
        {
            sample[i] = pool[i];
        }
        Array.Sort(sample);
        return sample;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int? result = FixedPoint.FindFixedPoint(new int[] { -6, 0, 2, 40 });
        Check(1, result != null && result == 2, "prompt example | Expected: 2, Got: " + Fmt(result));

        result = FixedPoint.FindFixedPoint(new int[] { 1, 5, 7, 8 });
        Check(2, result == null, "prompt example with no fixed point (null stands for False) | Expected: null, Got: "
                + Fmt(result));

        result = FixedPoint.FindFixedPoint(new int[] { 0, 5 });
        Check(3, result != null && result == 0, "a fixed point at index 0 is the integer 0, not null | Got: " + Fmt(result));

        result = FixedPoint.FindFixedPoint(new int[] { });
        Check(4, result == null, "empty array | Got: " + Fmt(result));

        result = FixedPoint.FindFixedPoint(new int[] { -3, -1, 2, 7 });
        Check(5, result != null && result == 2, "negatives before the fixed point | Got: " + Fmt(result));

        result = FixedPoint.FindFixedPoint(new int[] { -5, -4, -3, 3 });
        Check(6, result != null && result == 3, "fixed point at the last index | Got: " + Fmt(result));

        result = FixedPoint.FindFixedPoint(new int[] { 0, 1, 2, 3 });
        Check(7, result != null && result >= 0 && result <= 3, "every element is a fixed point; any one will do | Got: "
                + Fmt(result));

        int? single0 = FixedPoint.FindFixedPoint(new int[] { 0 });
        Check(8, FixedPoint.FindFixedPoint(new int[] { 5 }) == null && single0 != null && single0 == 0, "single elements");
        Check(9, FixedPoint.FindFixedPoint(new int[] { 2, 3, 4 }) == null && FixedPoint.FindFixedPoint(new int[] { -3, -2, -1 }) == null,
                "all values above or all below their index");

        JavaRandom rng = new JavaRandom(99);
        int bad = 0;
        int found = 0;
        int missing = 0;
        for (int round = 0; round < 3000; round++)
        {
            int size = rng.NextInt(10);
            int[] values = SortedSample(rng, -8, 14, size);
            int? r = FixedPoint.FindFixedPoint(values);
            List<int> expected = FixedPoint.FindFixedPointsLinear(values);
            bool wrong;
            if (expected.Count > 0)
            {
                found++;
                wrong = r == null || !expected.Contains(r.Value);
            }
            else
            {
                missing++;
                wrong = r != null;
            }
            if (wrong)
            {
                bad++;
            }
        }
        Check(10, bad == 0 && found > 300 && missing > 300, "3000 seeded random sorted distinct arrays: finds a true "
                + "fixed point exactly when one exists (" + found + " with, " + missing + " without) | Bad: " + bad);

        int million = 1_000_000;
        int[] below = new int[million];
        int[] identity = new int[million];
        for (int i = 0; i < million; i++)
        {
            below[i] = i - million;
            identity[i] = i;
        }
        int? fromIdentity = FixedPoint.FindFixedPoint(identity);
        Check(11, FixedPoint.FindFixedPoint(below) == null && fromIdentity != null && fromIdentity >= 0 && fromIdentity < million,
                "a million elements");

        // --- second prompt: the LOWEST fixed point, null when absent ---
        result = FixedPoint.FindLowestFixedPoint(new int[] { -5, -3, 2, 3 });
        Check(12, result != null && result == 2, "second prompt: [-5, -3, 2, 3] has fixed points 2 and 3; the lowest "
                + "is 2 | Got: " + Fmt(result));

        int? zeroFirst = FixedPoint.FindLowestFixedPoint(new int[] { 0, 5 });
        int? run = FixedPoint.FindLowestFixedPoint(new int[] { 0, 1, 2, 3 });
        int? last = FixedPoint.FindLowestFixedPoint(new int[] { -2, -1, 0, 3 });
        bool ok = FixedPoint.FindLowestFixedPoint(new int[] { }) == null && FixedPoint.FindLowestFixedPoint(new int[] { 1, 5, 7 }) == null
                && zeroFirst != null && zeroFirst == 0 && run != null && run == 0 && last != null && last == 3
                && FixedPoint.FindLowestFixedPoint(new int[] { -3, -2, -1 }) == null;
        Check(13, ok, "empty, none, index 0 (returned as 0, not null), a run of fixed points (the first one) and the "
                + "last index");

        bad = 0;
        for (int round = 0; round < 3000; round++)
        {
            int[] values = SortedSample(rng, -8, 14, rng.NextInt(10));
            List<int> expected = FixedPoint.FindFixedPointsLinear(values);
            int? lowest = FixedPoint.FindLowestFixedPoint(values);
            int? want = expected.Count == 0 ? (int?)null : expected[0];
            if (lowest != want)
            {
                bad++;
            }
        }
        Check(14, bad == 0, "3000 seeded random sorted distinct arrays: the lowest fixed point equals the first hit "
                + "of a linear scan | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
