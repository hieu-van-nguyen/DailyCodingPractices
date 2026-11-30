/*
 * This problem was asked by Facebook.
 *
 * Given an array of integers in which two elements appear exactly once and
 * all other elements appear exactly twice, find the two elements that
 * appear only once.
 *
 * For example, given the array [2, 4, 6, 8, 10, 2, 6, 10], return 4 and 8.
 * The order does not matter.
 *
 * Follow-up: Can you do this in linear time and constant space?
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_bit_manipulation_TwoSingleNumbers;

public static class TwoSingleNumbers
{
    /// <summary>
    /// Finds the two elements that appear only once (every other element appears exactly twice).
    ///
    /// Linear time, constant space (this is the follow-up solution). XOR of the whole array cancels every pair
    /// and leaves a ^ b, where a and b are the two singles; a != b so that value is non-zero. Any set bit of
    /// a ^ b is a bit where a and b differ, so use the lowest set bit to split the numbers into two groups: those
    /// with the bit set and those without. a and b land in different groups, and every duplicate pair stays
    /// together in one group, so XOR-ing each group separately cancels the pairs and leaves exactly one single per
    /// group.
    ///
    /// Returns the two numbers as a 2-element array sorted ascending (the order is arbitrary in the prompt;
    /// sorting makes the result deterministic). Works for any <c>int</c> values, negatives included. If the input
    /// does not follow the rule the result is unspecified.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int[] FindTwoSingles(int[] nums)
    {
        int xorAll = 0;
        foreach (int num in nums)
        {
            xorAll ^= num;
        }

        int lowestBit = xorAll & unchecked(-xorAll);

        int a = 0;
        int b = 0;
        foreach (int num in nums)
        {
            if ((num & lowestBit) != 0)
            {
                a ^= num;
            }
            else
            {
                b ^= num;
            }
        }
        return new int[] {Math.Min(a, b), Math.Max(a, b)};
    }
}

// --- Test Suite ---

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        unchecked
        {
            seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
            return (int)(seed >>> (48 - bits));
        }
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
        for (int u = r; u - (r = u % bound) + m < 0; u = Next(31))
        {
        }
        return r;
    }
}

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

    private static string Fmt(int[] xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] {2, 4, 6, 8, 10, 2, 6, 10},
            new int[] {1, 2},
            new int[] {0, 1},                         // one single is 0
            new int[] {5, 5, 3, 9, 3, 7},
            new int[] {-1, 2, -1, 3},                 // negative duplicates
            new int[] {-4, 6, 6, 8},                  // negative single
            new int[] {1, 1, 2, 2, 3, 4, 3, 5},
        };
        int[][] expected =
        {
            new int[] {4, 8}, new int[] {1, 2}, new int[] {0, 1}, new int[] {7, 9},
            new int[] {2, 3}, new int[] {-4, 8}, new int[] {4, 5},
        };

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            int[] result = TwoSingleNumbers.FindTwoSingles(inputs[i]);
            Check(number, result.SequenceEqual(expected[i]), "nums=" + Fmt(inputs[i])
                    + " | Expected: " + Fmt(expected[i]) + ", Got: " + Fmt(result));
        }

        number++;
        Check(number, TwoSingleNumbers.FindTwoSingles(new int[] {int.MinValue, 7, 7, int.MaxValue})
                        .SequenceEqual(new int[] {int.MinValue, int.MaxValue})
                        && TwoSingleNumbers.FindTwoSingles(new int[] {-5, int.MinValue, -5, 3})
                        .SequenceEqual(new int[] {int.MinValue, 3}),
                "int.MinValue and MaxValue as singles (lowest set bit may be the sign bit)");

        number++;
        JavaRandom rng = new JavaRandom(34);
        int bad = 0;
        for (int round = 0; round < 2000; round++)
        {
            HashSet<int> used = new HashSet<int>();
            List<int> list = new List<int>();
            int[] singles = new int[2];
            for (int s = 0; s < 2; )
            {
                int v = rng.NextInt(3) == 0 ? rng.NextInt(21) - 10 : rng.NextInt();
                if (used.Add(v))
                {
                    singles[s++] = v;
                    list.Add(v);
                }
            }
            int pairs = rng.NextInt(10);
            for (int p = 0; p < pairs; p++)
            {
                int v = rng.NextInt(3) == 0 ? rng.NextInt(21) - 10 : rng.NextInt();
                if (used.Add(v))
                {
                    list.Add(v);
                    list.Add(v);
                }
            }
            // Collections.shuffle(list, rng)
            for (int i = list.Count; i > 1; i--)
            {
                int j = rng.NextInt(i);
                int tmp = list[i - 1];
                list[i - 1] = list[j];
                list[j] = tmp;
            }
            int[] nums = list.ToArray();
            Array.Sort(singles);
            if (!TwoSingleNumbers.FindTwoSingles(nums).SequenceEqual(singles))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "2000 seeded random shuffled arrays match the planted singles | Mismatches: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
