/*
 * This problem was asked by Twitter.
 *
 * Given a list of numbers, create an algorithm that arranges them in order
 * to form the largest possible integer. For example, given
 * [10, 7, 76, 415], you should return 77641510.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;
using System.Text;

namespace Dcp_array_LargestNumber;

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
internal sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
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
            while (u - r + m < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }
}

public static class LargestNumber
{
    /**
     * Order the numbers by a pairwise rule: a goes before b when the text a + b is greater than b + a ("7" before
     * "76" because 776 &gt; 767; "9" before "91" because 991 &gt; 919). This comparison is a consistent total order,
     * so sorting with it and joining the result gives the largest concatenation. Comparing plain numbers or plain
     * strings would be wrong, because a prefix like "7" has to be treated as if it repeated itself ("76" vs "7":
     * the 7 wins at 776).
     *
     * Returns a BigInteger (the concatenation can exceed any primitive type, mirroring Python's
     * arbitrary-precision int); an array of zeros gives 0 (not 000), and an empty array gives 0. Negative numbers
     * throw ArgumentException because they have no digits to concatenate in the intended sense.
     *
     * Time Complexity: O(n log n * d) for d digits per number
     * Space Complexity: O(n * d)
     *
     * (Named Compute because a member may not share its enclosing class's name in C#; Java: largestNumber.)
     */
    public static BigInteger Compute(int[] nums)
    {
        foreach (int x in nums)
        {
            if (x < 0)
            {
                throw new ArgumentException("numbers must be non-negative");
            }
        }

        List<string> texts = new List<string>();
        foreach (int x in nums)
        {
            texts.Add(x.ToString(CultureInfo.InvariantCulture));
        }
        // OrderBy is stable like Java's List.sort.
        texts = texts.OrderBy(t => t, Comparer<string>.Create((a, b) => string.CompareOrdinal(b + a, a + b))).ToList();
        if (texts.Count == 0)
        {
            return BigInteger.Zero;
        }
        return BigInteger.Parse(string.Join("", texts), CultureInfo.InvariantCulture);
    }

    /// <summary>Independent oracle: try every ordering.</summary>
    public static BigInteger LargestNumberBruteForce(int[] nums)
    {
        if (nums.Length == 0)
        {
            return BigInteger.Zero;
        }
        BigInteger?[] best = new BigInteger?[1];
        Permute(nums, new bool[nums.Length], new StringBuilder(), best);
        return best[0]!.Value;
    }

    private static void Permute(int[] nums, bool[] used, StringBuilder prefix, BigInteger?[] best)
    {
        int length = prefix.Length;
        bool complete = true;
        for (int i = 0; i < nums.Length; i++)
        {
            if (used[i])
            {
                continue;
            }
            complete = false;
            used[i] = true;
            prefix.Append(nums[i].ToString(CultureInfo.InvariantCulture));
            Permute(nums, used, prefix, best);
            prefix.Length = length;
            used[i] = false;
        }
        if (complete)
        {
            BigInteger value = BigInteger.Parse(prefix.ToString(), CultureInfo.InvariantCulture);
            if (best[0] is null || value.CompareTo(best[0]!.Value) > 0)
            {
                best[0] = value;
            }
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
            new int[] { 10, 7, 76, 415 },
            new int[] { },
            new int[] { 5 },
            new int[] { 0, 0, 0 },
            new int[] { 3, 30, 34, 5, 9 },
            new int[] { 1, 11, 111 },
            new int[] { 9, 91, 919 },   // order 9, 919, 91
            new int[] { 121, 12 },
            new int[] { 0, 10 },
            new int[] { 20, 1 },
        };
        long[] expected = { 77641510L, 0L, 5L, 0L, 9534330L, 111111L, 991991L, 12121L, 100L, 201L };

        int testNumber = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            testNumber++;
            BigInteger result = LargestNumber.Compute(inputs[i]);
            Check(testNumber, result == new BigInteger(expected[i]),
                    "nums=" + Fmt(inputs[i]) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(47);
        int[] pool = { 0, 1, 2, 9, 10, 11, 12, 19, 21, 90, 91, 100, 121, 919 };
        List<string> bad = new List<string>();
        for (int round = 0; round < 300; round++)
        {
            int[] nums = new int[rng.NextInt(7)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = pool[rng.NextInt(pool.Length)];
            }
            if (LargestNumber.Compute(nums) != LargestNumber.LargestNumberBruteForce(nums))
            {
                bad.Add(Fmt(nums));
            }
        }
        Check(testNumber, bad.Count == 0,
                "300 seeded random lists (heavy on shared prefixes) match all-permutations | Bad: "
                        + Fmt(bad.GetRange(0, Math.Min(2, bad.Count))));

        testNumber++;
        try
        {
            LargestNumber.Compute(new int[] { 3, -1 });
            Check(testNumber, false, "negative | Expected: IllegalArgumentException");
        }
        catch (ArgumentException)
        {
            Check(testNumber, true, "negative number raises IllegalArgumentException");
        }

        return failures > 0 ? 1 : 0;
    }
}
