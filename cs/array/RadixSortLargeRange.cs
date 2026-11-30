/*
 * This problem was asked by Amazon.
 *
 * Given an array of a million integers between zero and a billion, out of
 * order, how can you efficiently sort it? Assume that you cannot store an
 * array of a billion elements in memory.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Linq;

namespace Dcp_array_RadixSortLargeRange;

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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

public static class RadixSortLargeRange
{
    /// <summary>Sorts with the default digit size of 15 bits; see RadixSort(int[], int).</summary>
    public static int[] RadixSort(int[] nums)
    {
        return RadixSort(nums, 15);
    }

    /// <summary>
    /// LSD (least significant digit) radix sort. A direct counting sort would need a table with one slot per possible
    /// value, a billion of them, which is exactly what the prompt rules out. Instead, split every number into digits
    /// of bitsPerPass bits and sort by one digit at a time, least significant first, each pass with a small
    /// bucket table (2^15 = 32768 buckets) and keeping the previous order among equal digits (stability is what makes
    /// the passes combine into a full sort). Numbers below a billion need 30 bits, so two passes of 15 bits suffice;
    /// the number of passes adapts to the largest value present. Each pass is a stable counting sort (bucket counts,
    /// prefix offsets, then a stable scatter into a second array).
    ///
    /// Cost for n numbers below 2^b: about ceil(b / bitsPerPass) passes of O(n + 2^bitsPerPass), i.e. O(n) for a
    /// fixed range, versus O(n log n) for a comparison sort. Memory is O(n + 2^bitsPerPass), nowhere near a billion.
    /// (A comparison sort such as Array.Sort is also fine at a million elements; radix sort shows how to exploit the
    /// bounded range. For data too big for memory one would sort chunks and merge them.)
    ///
    /// Returns a new sorted array; the input is not modified. Negative numbers throw ArgumentException, as
    /// does bitsPerPass less than 1. Because the table has 2^bitsPerPass slots, bitsPerPass above 30 is also rejected
    /// with ArgumentException (in Python the value is unbounded; here ints keep it within a sane table size).
    ///
    /// Time Complexity: O(passes * (n + 2^bitsPerPass))
    /// Space Complexity: O(n + 2^bitsPerPass)
    /// </summary>
    public static int[] RadixSort(int[] nums, int bitsPerPass)
    {
        foreach (int x in nums)
        {
            if (x < 0)
            {
                throw new ArgumentException("numbers must be non-negative");
            }
        }
        if (bitsPerPass < 1)
        {
            throw new ArgumentException("bitsPerPass must be at least 1");
        }
        if (bitsPerPass > 30)
        {
            throw new ArgumentException("bitsPerPass must be at most 30");
        }

        int[] result = (int[])nums.Clone();
        if (result.Length < 2)
        {
            return result;
        }

        int mask = (1 << bitsPerPass) - 1;
        long largest = 0;
        foreach (int x in result)
        {
            largest = Math.Max(largest, (long)x);
        }
        int[] scratch = new int[result.Length];
        int shift = 0;
        while ((largest >> shift) != 0)
        {
            int[] offsets = new int[mask + 2];
            foreach (int x in result)
            {
                offsets[((x >> shift) & mask) + 1]++;
            }
            for (int b = 0; b <= mask; b++)
            {
                offsets[b + 1] += offsets[b];
            }
            foreach (int x in result)
            {
                scratch[offsets[(x >> shift) & mask]++] = x;
            }
            int[] tmp = result;
            result = scratch;
            scratch = tmp;
            shift += bitsPerPass;
        }
        return result;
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { },
            new int[] { 5 },
            new int[] { 3, 1, 2 },
            new int[] { 0, 0, 0 },
            new int[] { 1000000000, 0, 999999999, 1 },
            new int[] { 2, 2, 1, 1, 3, 3 },
            new int[] { 32768, 1, 32767, 65536, 32769 },    // digit boundaries at 2^15
        };
        int[][] expected =
        {
            new int[] { },
            new int[] { 5 },
            new int[] { 1, 2, 3 },
            new int[] { 0, 0, 0 },
            new int[] { 0, 1, 999999999, 1000000000 },
            new int[] { 1, 1, 2, 2, 3, 3 },
            new int[] { 1, 32767, 32768, 32769, 65536 },
        };

        int number = 0;
        for (int c = 0; c < inputs.Length; c++)
        {
            number++;
            int[] snapshot = (int[])inputs[c].Clone();
            int[] got = RadixSortLargeRange.RadixSort(inputs[c]);
            Check(number, got.SequenceEqual(expected[c]) && inputs[c].SequenceEqual(snapshot),
                "nums=" + Fmt(inputs[c]) + " | Expected: " + Fmt(expected[c]) + ", Got: "
                    + Fmt(got));
        }

        JavaRandom rng = new JavaRandom(71);

        number++;
        List<int> bad = new List<int>();
        foreach (int bits in new int[] { 1, 3, 8, 15, 16 })
        {
            int[] chunk = new int[3000];
            for (int i = 0; i < chunk.Length; i++)
            {
                chunk[i] = rng.NextInt(1_000_000_001);
            }
            int[] chunkSorted = (int[])chunk.Clone();
            Array.Sort(chunkSorted);
            if (!RadixSortLargeRange.RadixSort(chunk, bits).SequenceEqual(chunkSorted))
            {
                bad.Add(bits);
            }
        }
        Check(number, bad.Count == 0, "the result does not depend on the digit size (1, 3, 8, 15 and 16 bits) | Bad: "
            + Fmt(bad));

        number++;
        int[] data = new int[1_000_000];
        for (int i = 0; i < data.Length; i++)
        {
            data[i] = rng.NextInt(1_000_000_001);
        }
        Stopwatch stopwatch = Stopwatch.StartNew();
        int[] result = RadixSortLargeRange.RadixSort(data);
        stopwatch.Stop();
        double elapsed = stopwatch.Elapsed.TotalSeconds;
        int[] sorted = (int[])data.Clone();
        Array.Sort(sorted);
        bool ok = result.SequenceEqual(sorted) && elapsed < 10;
        Check(number, ok, "one million integers up to a billion, equal to the built-in sort | Radix took "
            + elapsed.ToString("F2", CultureInfo.InvariantCulture) + "s");

        number++;
        bool threw = false;
        try
        {
            RadixSortLargeRange.RadixSort(new int[] { 3, -1 });
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(number, threw, "negative number raises IllegalArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
