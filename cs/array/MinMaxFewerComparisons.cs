/*
 * This problem was asked by Facebook.
 *
 * Given an array of numbers of length N, find both the minimum and maximum
 * using less than 2 * (N - 2) comparisons
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_MinMaxFewerComparisons;

/// <summary>Exact port of java.util.Random's 48-bit linear congruential generator.</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + 0xBL) & Mask;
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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }
}

/// <summary>The smallest and the largest element found.</summary>
public record MinMax<T>(T Min, T Max);

public static class MinMaxFewerComparisons
{
    /// <summary>
    /// Finds the minimum and maximum of a list, processing the elements in PAIRS. Comparing the two members of a pair
    /// first tells which is the smaller and which the larger; only the smaller can set a new minimum and only the
    /// larger a new maximum, so a pair costs 3 comparisons instead of the 4 that testing each element against both
    /// extremes would take. (An odd length starts from the first element as both extremes; an even length starts from
    /// the first pair's single comparison.) The total is ceil(3N / 2) - 2 comparisons.
    ///
    /// Only "less than" (comparator(a, b) &lt; 0) is used, so every comparison made is counted by a caller
    /// who wraps the comparator in a counting one (see the tests).
    ///
    /// About the prompt's bound: ceil(3N/2) - 2 is below 2(N - 2) only from N = 6 on. For N &lt;= 5 the prompt's
    /// bound (2 or less for N = 3, and so on) is smaller than what any algorithm can achieve, since finding both
    /// extremes needs at least ceil(3N/2) - 2 comparisons in the worst case.
    ///
    /// Returns the (min, max) pair; an empty list throws ArgumentException.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static MinMax<T> FindMinMax<T>(List<T> nums, Comparison<T> comparator)
    {
        int n = nums.Count;
        if (n == 0)
        {
            throw new ArgumentException("array is empty");
        }

        T smallest;
        T largest;
        int start;
        if (n % 2 == 1)
        {
            smallest = nums[0];
            largest = nums[0];
            start = 1;
        }
        else
        {
            if (comparator(nums[1], nums[0]) < 0)
            {
                smallest = nums[1];
                largest = nums[0];
            }
            else
            {
                smallest = nums[0];
                largest = nums[1];
            }
            start = 2;
        }

        for (int i = start; i < n; i += 2)
        {
            T a = nums[i];
            T b = nums[i + 1];
            T low;
            T high;
            if (comparator(a, b) < 0)
            {
                low = a;
                high = b;
            }
            else
            {
                low = b;
                high = a;
            }
            if (comparator(low, smallest) < 0)
            {
                smallest = low;
            }
            if (comparator(largest, high) < 0)
            {
                largest = high;
            }
        }
        return new MinMax<T>(smallest, largest);
    }

    /// <summary>
    /// Convenience version for an int array: returns {minimum, maximum}; an empty array throws
    /// ArgumentException. Same algorithm and comparison count as the generic version.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n) for the copied list (the algorithm itself is O(1))
    /// </summary>
    public static int[] FindMinMax(int[] nums)
    {
        List<int> boxed = new List<int>(nums.Length);
        foreach (int x in nums)
        {
            boxed.Add(x);
        }
        MinMax<int> result = FindMinMax(boxed, (p, q) => p.CompareTo(q));
        return new int[] { result.Min, result.Max };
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

    /// <summary>Counts every comparison made through the comparators it hands out (the Python 'Counted' class).</summary>
    private static int comparisons = 0;

    private static Comparison<T> Counting<T>() where T : IComparable<T>
    {
        return (a, b) =>
        {
            comparisons++;
            return a.CompareTo(b);
        };
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 3, 1, 4, 1, 5, 9, 2, 6 }, new int[] { 7 }, new int[] { 2, 1 }, new int[] { 5, 5, 5 },
            new int[] { -3, -8, 0, 12, -1 }, new int[] { 1, 2, 3, 4, 5, 6, 7 }, new int[] { 7, 6, 5, 4, 3, 2, 1 },
        };
        int[][] expected =
        {
            new int[] { 1, 9 }, new int[] { 7, 7 }, new int[] { 1, 2 }, new int[] { 5, 5 },
            new int[] { -8, 12 }, new int[] { 1, 7 }, new int[] { 1, 7 },
        };

        int number = 0;
        for (int c = 0; c < inputs.Length; c++)
        {
            number++;
            int[] result = MinMaxFewerComparisons.FindMinMax(inputs[c]);
            Check(number, result.SequenceEqual(expected[c]), $"nums={Fmt(inputs[c])} | Expected: "
                + $"{Fmt(expected[c])}, Got: {Fmt(result)}");
        }

        JavaRandom rng = new JavaRandom(54);
        number++;
        List<string> bad = new List<string>();
        for (int n = 1; n < 60; n++)
        {
            for (int rep = 0; rep < 5; rep++)
            {
                List<int> nums = new List<int>();
                int min = int.MaxValue;
                int max = int.MinValue;
                for (int i = 0; i < n; i++)
                {
                    int v = rng.NextInt(41) - 20;
                    nums.Add(v);
                    min = Math.Min(min, v);
                    max = Math.Max(max, v);
                }
                comparisons = 0;
                MinMax<int> result = MinMaxFewerComparisons.FindMinMax(nums, Counting<int>());
                int used = comparisons;
                int ceilBound = (3 * n + 1) / 2 - 2;
                if (result.Min != min || result.Max != max || used != ceilBound)
                {
                    bad.Add("(" + n + ", " + used + ", " + ceilBound + ")");
                }
            }
        }
        Check(number, bad.Count == 0, "N = 1..59: correct extremes using exactly ceil(3N/2) - 2 comparisons | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        List<int> badN = new List<int>();
        for (int n = 6; n < 200; n++)
        {
            List<double> nums = new List<double>();
            for (int i = 0; i < n; i++)
            {
                nums.Add(rng.NextDouble());
            }
            comparisons = 0;
            MinMaxFewerComparisons.FindMinMax(nums, Counting<double>());
            if (!(comparisons < 2 * (n - 2)))
            {
                badN.Add(n);
            }
        }
        Check(number, badN.Count == 0, "the prompt's bound (< 2(N - 2)) holds for every N from 6 to 199 | Bad: "
            + Fmt(badN.GetRange(0, Math.Min(3, badN.Count))));

        number++;
        List<string> small = new List<string>();
        bool ok = true;
        for (int n = 1; n < 6; n++)
        {
            List<int> nums = new List<int>();
            for (int i = 0; i < n; i++)
            {
                nums.Add(i);
            }
            comparisons = 0;
            MinMaxFewerComparisons.FindMinMax(nums, Counting<int>());
            int bound = 2 * (n - 2);
            small.Add(n + "=(" + comparisons + ", " + bound + ")");
            if (bound > 0 && comparisons < bound)
            {
                ok = false;
            }
        }
        Check(number, ok, "for N = 1..5 the prompt's bound cannot be met (used, bound): {"
            + string.Join(", ", small) + "}");

        number++;
        bool threw = false;
        try
        {
            MinMaxFewerComparisons.FindMinMax(new int[0]);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(number, threw, "empty list raises IllegalArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
