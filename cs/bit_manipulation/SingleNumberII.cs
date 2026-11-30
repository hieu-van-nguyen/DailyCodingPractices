/*
 * This problem was asked by Google.
 *
 * Given an array of integers where every integer occurs three times except
 * for one integer, which only occurs once, find and return the
 * non-duplicated integer.
 *
 * For example, given [6, 1, 3, 3, 3, 6, 6], return 1. Given
 * [13, 19, 13, 13], return 19.
 *
 * Do this in O(N) time and O(1) space.
 *
 * Note: the Python implementation assumes non-negative integers, because Python integers are
 * arbitrary-precision and the bitwise trick below relies on a fixed-width two's-complement representation. The
 * C# port uses 32-bit int, which is exactly that fixed-width representation, so it also handles negative
 * numbers.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_bit_manipulation_SingleNumberII;

/// <summary>java.util.Random's exact 48-bit linear congruential generator, so seeded tests see Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + 0xBL) & Mask;
        return unchecked((int)(seed >>> (48 - bits)));
    }

    public int NextInt()
    {
        return Next(32);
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
        for (int u = r; ; u = Next(31))
        {
            r = u % bound;
            if (unchecked(u - r + m) >= 0)
            {
                return r;
            }
        }
    }
}

public static class SingleNumberII
{
    /// <summary>
    /// Finds the integer that occurs once when every other integer occurs three times.
    ///
    /// Tracks, per bit position, how many numbers seen so far have that bit set -- but only modulo 3, using two
    /// accumulators instead of 32 separate counters. ones holds bits that have appeared exactly once
    /// (mod 3) since being last cleared; twos holds bits that have appeared exactly twice (mod 3). A bit
    /// cycles ones -&gt; twos -&gt; cleared as it's seen a 1st, 2nd, and 3rd time, so any bit still set in
    /// ones after processing every number belongs to the singleton.
    ///
    /// Supported range: any int, negative values included. An empty array returns 0 (as in the Python
    /// version); input that does not follow the three-times rule gives an unspecified result.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int SingleNumber(int[] nums)
    {
        int ones = 0;
        int twos = 0;

        foreach (int num in nums)
        {
            ones = (ones ^ num) & ~twos;
            twos = (twos ^ num) & ~ones;
        }

        return ones;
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

    /// <summary>Arrays.toString for an int array: [1, 2, 3].</summary>
    private static string FmtArray(int[] xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    /// <summary>Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, nextInt(i)).</summary>
    private static void Shuffle(List<int> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            int tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] {6, 1, 3, 3, 3, 6, 6},
            new int[] {13, 19, 13, 13},
            new int[] {0, 0, 0, 5},
            new int[] {42},
            new int[] {2, 2, 2, 7, 7, 7, 9},
        };
        int[] expected = {1, 19, 5, 42, 9};

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            int result = SingleNumberII.SingleNumber(inputs[i]);
            Check(number, result == expected[i],
                    $"Input: {FmtArray(inputs[i])} | Expected: {expected[i]}, Got: {result}");
        }

        number++;
        Check(number, SingleNumberII.SingleNumber(new int[] {-7, -7, 4, -7}) == 4
                        && SingleNumberII.SingleNumber(new int[] {-3, 5, 5, 5, -3, -3, -2}) == -2
                        && SingleNumberII.SingleNumber(new int[] {int.MinValue, 9, 9, 9}) == int.MinValue
                        && SingleNumberII.SingleNumber(new int[] {int.MaxValue, int.MaxValue, -1, int.MaxValue}) == -1
                        && SingleNumberII.SingleNumber(new int[0]) == 0,
                "negative numbers, Integer.MIN_VALUE and the empty array (a Java extension of the non-negative Python version)");

        number++;
        JavaRandom rng = new JavaRandom(33);
        int bad = 0;
        for (int round = 0; round < 2000; round++)
        {
            List<int> list = new List<int>();
            Dictionary<int, int> counts = new Dictionary<int, int>();
            int single = rng.NextInt();
            list.Add(single);
            counts[single] = 1;
            int groups = rng.NextInt(8);
            for (int g = 0; g < groups; g++)
            {
                int v = rng.NextInt(4) == 0 ? rng.NextInt(7) - 3 : rng.NextInt();
                if (counts.ContainsKey(v))
                {
                    continue;
                }
                counts[v] = 3;
                list.Add(v);
                list.Add(v);
                list.Add(v);
            }
            Shuffle(list, rng);
            int[] nums = new int[list.Count];
            int oracle = 0;
            for (int k = 0; k < nums.Length; k++)
            {
                nums[k] = list[k];
            }
            foreach (KeyValuePair<int, int> e in counts)
            {
                if (e.Value == 1)
                {
                    oracle = e.Key;
                }
            }
            if (SingleNumberII.SingleNumber(nums) != oracle)
            {
                bad++;
            }
        }
        Check(number, bad == 0, "2000 seeded random shuffled arrays match a frequency-map oracle | Mismatches: " + bad);

        number++;
        int[] big = new int[3 * 50000 + 1];
        for (int i = 0; i < 50000; i++)
        {
            big[3 * i] = i;
            big[3 * i + 1] = i;
            big[3 * i + 2] = i;
        }
        big[big.Length - 1] = 123456789;
        Check(number, SingleNumberII.SingleNumber(big) == 123456789, "150001 elements in one linear pass finds the single number");

        return failures > 0 ? 1 : 0;
    }
}
