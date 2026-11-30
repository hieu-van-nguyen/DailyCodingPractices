/*
 * This problem was asked by Two Sigma.
 *
 * You are given an unsorted list of 999,000 unique integers, each from 1 and 1,000,000.
 * Find the missing 1000 numbers. What is the computational and space complexity of your solution?
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_FindMissingNumbers;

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

    /// <summary>Same as Collections.shuffle(list, rnd) for a random-access list.</summary>
    public static void Shuffle<T>(List<T> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }
}

public static class FindMissingNumbers
{
    private const int DefaultUpper = 1_000_000;

    /** Same as FindMissingBitmap(int[], int) with upper = 1,000,000. */
    public static List<int> FindMissingBitmap(int[] numbers)
    {
        return FindMissingBitmap(numbers, DefaultUpper);
    }

    /**
     * Mark which values are present in a bitmap, then report the unmarked ones, in increasing order.
     * 1. Allocate one bit per possible value 1..upper (a byte array of (upper + 1) / 8 rounded up bytes:
     *    125 KB for a million).
     * 2. Set the bit of every number in the array.
     * 3. Scan the values 1..upper in order and collect those whose bit is clear.
     *
     * The result comes out already sorted. Input checks: every number must be in 1..upper and appear only
     * once (the prompt promises unique values), otherwise ArgumentException. (The Python original
     * also rejects non-integers; an int[] makes that impossible. A negative upper is rejected too.)
     *
     * Complexity: one pass over the n inputs plus one pass over the range:
     * Time Complexity: O(n + upper), here about 2 million steps
     * Space Complexity: O(upper) bits, here 125 KB, plus the output of k missing numbers
     * (O(1) extra beyond that bitmap; it does not grow with n)
     */
    public static List<int> FindMissingBitmap(int[] numbers, int upper)
    {
        if (upper < 0)
        {
            throw new ArgumentException("upper must not be negative");
        }
        byte[] bitmap = new byte[(upper >> 3) + 1];
        foreach (int value in numbers)
        {
            if (value < 1 || value > upper)
            {
                throw new ArgumentException($"{value} is not an integer from 1 to {upper}");
            }
            int index = value >> 3;
            int bit = 1 << (value & 7);
            if ((bitmap[index] & bit) != 0)
            {
                throw new ArgumentException($"{value} appears more than once");
            }
            bitmap[index] = (byte)(bitmap[index] | bit);
        }
        List<int> missing = new List<int>();
        for (int value = 1; value <= upper; value++)
        {
            if ((bitmap[value >> 3] & (1 << (value & 7))) == 0)
            {
                missing.Add(value);
            }
        }
        return missing;
    }

    /** Same as FindMissingBySorting(int[], int) with upper = 1,000,000. */
    public static List<int> FindMissingBySorting(int[] numbers)
    {
        return FindMissingBySorting(numbers, DefaultUpper);
    }

    /**
     * Alternative that needs no extra bitmap when the array may be sorted in place: sort, then walk the sorted
     * array and the expected values 1..upper together and report the gaps. Validation is the same as for the
     * bitmap version (ArgumentException).
     *
     * Time Complexity: O(n log n)
     * Space Complexity: O(1) extra if sorted in place (this version sorts a copy: O(n))
     */
    public static List<int> FindMissingBySorting(int[] numbers, int upper)
    {
        int[] ordered = (int[])numbers.Clone();
        Array.Sort(ordered);
        List<int> missing = new List<int>();
        long expected = 1;
        foreach (int value in ordered)
        {
            if (value < 1 || value > upper)
            {
                throw new ArgumentException($"{value} is not an integer from 1 to {upper}");
            }
            if (value < expected)
            {
                throw new ArgumentException($"{value} appears more than once");
            }
            for (long gap = expected; gap < value; gap++)
            {
                missing.Add((int)gap);
            }
            expected = (long)value + 1;
        }
        for (long gap = expected; gap <= upper; gap++)
        {
            missing.Add((int)gap);
        }
        return missing;
    }

    /** Same as FindMissingBySetDifference(int[], int) with upper = 1,000,000. */
    public static List<int> FindMissingBySetDifference(int[] numbers)
    {
        return FindMissingBySetDifference(numbers, DefaultUpper);
    }

    /**
     * Independent oracle: the set of all values 1..upper minus the set of values present, in increasing order.
     */
    public static List<int> FindMissingBySetDifference(int[] numbers, int upper)
    {
        HashSet<int> present = new HashSet<int>();
        foreach (int value in numbers)
        {
            present.Add(value);
        }
        List<int> missing = new List<int>();
        for (int value = 1; value <= upper; value++)
        {
            if (!present.Contains(value))
            {
                missing.Add(value);
            }
        }
        return missing;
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

    private static List<int> ListOf(params int[] values)
    {
        List<int> list = new List<int>();
        foreach (int value in values)
        {
            list.Add(value);
        }
        return list;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        JavaRandom rng = new JavaRandom(190);
        List<int> everything = new List<int>();
        for (int value = 1; value <= 1_000_000; value++)
        {
            everything.Add(value);
        }
        JavaRandom.Shuffle(everything, rng);
        List<int> missing = new List<int>(everything.GetRange(0, 1000));
        missing.Sort();
        int[] present = new int[999_000];                     // the remaining values, already in shuffled order
        for (int i = 0; i < present.Length; i++)
        {
            present[i] = everything[1000 + i];
        }

        List<int> result = FindMissingNumbers.FindMissingBitmap(present);
        Check(1, result.SequenceEqual(missing) && result.Count == 1000,
                "the prompt's scale: 999000 unique numbers from 1..1000000, the 1000 missing ones found (bitmap, O(n + N) time, 125 KB) | Found "
                        + result.Count);

        result = FindMissingNumbers.FindMissingBySorting(present);
        Check(2, result.SequenceEqual(missing), "the sorting method finds the same 1000 numbers (O(n log n))");

        Check(3, FindMissingNumbers.FindMissingBySetDifference(present).SequenceEqual(missing), "the set-difference oracle agrees");

        int[][] numbersCases =
        {
            new int[] { }, new int[] { 1, 2, 3 }, new int[] { 3, 1 }, new int[] { 5 }, new int[] { 1 }, new int[] { }
        };
        int[] uppers = { 5, 3, 4, 5, 1, 0 };
        List<List<int>> expectedCases = new List<List<int>>
        {
            ListOf(1, 2, 3, 4, 5), ListOf(), ListOf(2, 4), ListOf(1, 2, 3, 4), ListOf(), ListOf()
        };
        int testNumber = 3;
        for (int i = 0; i < numbersCases.Length; i++)
        {
            testNumber++;
            List<int> bitmap = FindMissingNumbers.FindMissingBitmap(numbersCases[i], uppers[i]);
            List<int> sorting = FindMissingNumbers.FindMissingBySorting(numbersCases[i], uppers[i]);
            List<int> oracle = FindMissingNumbers.FindMissingBySetDifference(numbersCases[i], uppers[i]);
            bool ok = bitmap.SequenceEqual(expectedCases[i]) && sorting.SequenceEqual(expectedCases[i])
                    && oracle.SequenceEqual(expectedCases[i]);
            Check(testNumber, ok, Fmt(numbersCases[i]) + " within 1.." + uppers[i] + " | Expected: "
                    + Fmt(expectedCases[i]) + ", Got: " + Fmt(bitmap));
        }

        testNumber++;
        // The Python test also feeds 1.5, "2" and True; an int[] cannot hold those, so only the int cases remain.
        int[][] badInputs =
        {
            new int[] { 0, 1 }, new int[] { 1, 6 }, new int[] { 1, 1 }, new int[] { -3 }
        };
        List<string> accepted = new List<string>();
        foreach (int[] numbers in badInputs)
        {
            try
            {
                FindMissingNumbers.FindMissingBitmap(numbers, 5);
                accepted.Add("findMissingBitmap " + Fmt(numbers));
            }
            catch (ArgumentException)
            {
                // rejected, as required
            }
            try
            {
                FindMissingNumbers.FindMissingBySorting(numbers, 5);
                accepted.Add("findMissingBySorting " + Fmt(numbers));
            }
            catch (ArgumentException)
            {
                // rejected, as required
            }
        }
        Check(testNumber, accepted.Count == 0, "out-of-range and repeated values are rejected | Accepted: " + Fmt(accepted));

        testNumber++;
        int bad = 0;
        string firstBad = "[]";
        for (int round = 0; round < 500; round++)
        {
            int upper = 1 + rng.NextInt(60);
            List<int> values = new List<int>();
            for (int v = 1; v <= upper; v++)
            {
                values.Add(v);
            }
            JavaRandom.Shuffle(values, rng);
            int[] numbers = values.GetRange(0, rng.NextInt(upper + 1)).ToArray();
            List<int> expected = FindMissingNumbers.FindMissingBySetDifference(numbers, upper);
            if (!FindMissingNumbers.FindMissingBitmap(numbers, upper).SequenceEqual(expected)
                    || !FindMissingNumbers.FindMissingBySorting(numbers, upper).SequenceEqual(expected))
            {
                if (bad == 0)
                {
                    firstBad = "(" + upper + ", " + Fmt(numbers) + ")";
                }
                bad++;
            }
        }
        Check(testNumber, bad == 0, "500 seeded random small cases match the oracle | Bad: " + firstBad);

        return failures > 0 ? 1 : 0;
    }
}
