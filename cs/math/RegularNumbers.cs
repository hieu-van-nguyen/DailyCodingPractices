/*
 * This problem was asked by Google.
 *
 * A regular number in mathematics is defined as one which evenly divides some
 * power of 60. Equivalently, we can say that a regular number is one whose
 * only prime divisors are 2, 3, and 5.
 *
 * These numbers have had many applications, from helping ancient Babylonians
 * keep time to tuning instruments according to the diatonic scale.
 *
 * Given an integer N, write a program that returns, in order, the first N
 * regular numbers
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_math_RegularNumbers;

public static class RegularNumbers
{
    /// <summary>
    /// Builds the numbers in order with three pointers instead of testing every integer. Every regular number
    /// after 1 is a smaller regular number times 2, 3 or 5, so keep, for each factor, a pointer to the smallest
    /// regular number whose multiple by that factor has not been used yet. The next regular number is the
    /// smallest of the three candidates; every pointer that produced it advances (so a value like 6 = 2 * 3 =
    /// 3 * 2 is appended only once).
    ///
    /// 1 counts (it divides 60^0 and has no prime divisors). N &lt;= 0 gives an empty list. Values are longs
    /// (fine for several hundred thousand numbers); OverflowException (an ArithmeticException) is thrown if one
    /// would overflow.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// </summary>
    public static List<long> FirstRegularNumbers(int n)
    {
        List<long> regular = new List<long>();
        if (n <= 0)
        {
            return regular;
        }
        regular.Add(1L);
        int i2 = 0;
        int i3 = 0;
        int i5 = 0;
        while (regular.Count < n)
        {
            long next2 = checked(regular[i2] * 2L);
            long next3 = checked(regular[i3] * 3L);
            long next5 = checked(regular[i5] * 5L);
            long smallest = Math.Min(next2, Math.Min(next3, next5));
            regular.Add(smallest);
            if (smallest == next2)
            {
                i2++;
            }
            if (smallest == next3)
            {
                i3++;
            }
            if (smallest == next5)
            {
                i5++;
            }
        }
        return regular;
    }

    /// <summary>Independent oracle: test each integer in turn by stripping factors of 2, 3 and 5.</summary>
    public static List<long> FirstRegularNumbersByTrial(int n)
    {
        List<long> found = new List<long>();
        long candidate = 1;
        while (found.Count < n)
        {
            long rest = candidate;
            foreach (long prime in new long[] { 2, 3, 5 })
            {
                while (rest % prime == 0)
                {
                    rest /= prime;
                }
            }
            if (rest == 1)
            {
                found.Add(candidate);
            }
            candidate++;
        }
        return found;
    }

    /// <summary>Second independent check, straight from the prompt's first definition.</summary>
    public static bool DividesAPowerOf60(long number, int maxPower)
    {
        BigInteger divisor = new BigInteger(number);
        BigInteger power = BigInteger.One;
        for (int i = 0; i < maxPower; i++)
        {
            if (BigInteger.Remainder(power, divisor).IsZero)
            {
                return true;
            }
            power = power * new BigInteger(60);
        }
        return false;
    }

    public static bool DividesAPowerOf60(long number)
    {
        return DividesAPowerOf60(number, 64);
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

    private static List<long> Longs(params long[] values)
    {
        List<long> result = new List<long>();
        foreach (long v in values)
        {
            result.Add(v);
        }
        return result;
    }

    /// <summary>Java's List.toString(): [1, 2, 3].</summary>
    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items.Select(x => Convert.ToString(x, CultureInfo.InvariantCulture))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<long> expected = Longs(1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 27, 30, 32, 36, 40, 45, 48,
                50, 54, 60);
        List<long> result = RegularNumbers.FirstRegularNumbers(26);
        Check(1, result.SequenceEqual(expected), "the first 26 regular numbers, up to 60 | Got: " + Fmt(result));

        Check(2, RegularNumbers.FirstRegularNumbers(0).Count == 0 && RegularNumbers.FirstRegularNumbers(-5).Count == 0, "N <= 0 gives an empty list");
        Check(3, RegularNumbers.FirstRegularNumbers(1).SequenceEqual(Longs(1)), "N = 1");

        result = RegularNumbers.FirstRegularNumbers(10);
        Check(4, result.SequenceEqual(Longs(1, 2, 3, 4, 5, 6, 8, 9, 10, 12)), "the first 10 (7 and 11 are skipped) | Got: " + Fmt(result));

        result = RegularNumbers.FirstRegularNumbers(1000);
        Check(5, result.SequenceEqual(RegularNumbers.FirstRegularNumbersByTrial(1000)), "the first 1000 match trial division");

        bool ok = new HashSet<long>(result).Count == result.Count;
        for (int i = 0; i + 1 < result.Count; i++)
        {
            ok &= result[i] < result[i + 1];
        }
        Check(6, ok, "strictly increasing, no duplicates");

        ok = true;
        foreach (long number in RegularNumbers.FirstRegularNumbers(200))
        {
            ok &= RegularNumbers.DividesAPowerOf60(number);
        }
        Check(7, ok, "each of the first 200 divides some power of 60 (the prompt's own definition)");

        SortedSet<long> below100 = new SortedSet<long>();
        foreach (long number in RegularNumbers.FirstRegularNumbers(40))
        {
            if (number <= 100)
            {
                below100.Add(number);
            }
        }
        SortedSet<long> expectedBelow100 = new SortedSet<long>();
        for (long number = 1; number <= 100; number++)
        {
            if (RegularNumbers.DividesAPowerOf60(number))
            {
                expectedBelow100.Add(number);
            }
        }
        Check(8, below100.SetEquals(expectedBelow100), "the numbers up to 100 that divide a power of 60 are exactly the regular ones, none missed | Got: " + Fmt(below100));

        result = RegularNumbers.FirstRegularNumbers(5000);
        bool sortedDistinct = new SortedSet<long>(result).SequenceEqual(result);
        Check(9, result.Count == 5000 && result.GetRange(0, 50).SequenceEqual(RegularNumbers.FirstRegularNumbersByTrial(50)) && sortedDistinct,
                "5000 numbers are generated in order");

        List<int> bad = new List<int>();
        for (int n = 0; n < 80; n++)
        {
            if (!RegularNumbers.FirstRegularNumbers(n).SequenceEqual(RegularNumbers.FirstRegularNumbersByTrial(n)))
            {
                bad.Add(n);
            }
        }
        Check(10, bad.Count == 0, "every N from 0 to 79 matches trial division | Bad: " + Fmt(bad.Take(3)));

        return failures > 0 ? 1 : 0;
    }
}
