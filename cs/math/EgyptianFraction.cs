/*
 * This problem was asked by Palantir.
 *
 * The ancient Egyptians used to express fractions as a sum of several terms
 * where each numerator is one. For example, 4 / 13 can be represented as
 * 1 / 4 + 1 / 18 + 1 / 468.
 *
 * Create an algorithm to turn an ordinary fraction a / b, where a < b, into
 * an Egyptian fraction.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_math_EgyptianFraction;

public static class EgyptianFraction
{
    /**
     * Fibonacci-Sylvester greedy method. Repeatedly take the largest unit fraction that still fits:
     * 1/d with d = ceil(b / a). What remains, a/b - 1/d = (a*d - b) / (b*d), has a strictly smaller numerator
     * than a, so the numerators shrink and the process must stop, in at most a steps (the remainder reaches 0).
     * The denominators come out strictly increasing, so all terms are distinct. For 4/13 it yields the prompt's
     * 1/4 + 1/18 + 1/468.
     *
     * Returns the list of denominators [d1, d2, ...] meaning 1/d1 + 1/d2 + .... Requires 0 < a < b
     * (ArgumentException otherwise). The fraction need not be in lowest terms: 2/4 gives [2].
     *
     * The denominators can grow very fast (doubly exponentially in the worst case), so they are returned as
     * BigIntegers, which are exact like Python's unbounded integers.
     *
     * (Java's egyptianFraction is named Compute here: a member may not share its enclosing type's name.)
     *
     * Time Complexity: O(a) steps, each on possibly large integers
     * Space Complexity: O(a) terms
     */
    public static List<BigInteger> Compute(long a, long b)
    {
        if (!(0 < a && a < b))
        {
            throw new ArgumentException("need integers with 0 < a < b");
        }
        BigInteger numerator = new BigInteger(a);
        BigInteger denominator = new BigInteger(b);
        List<BigInteger> denominators = new List<BigInteger>();
        while (numerator.Sign != 0)
        {
            BigInteger quotient = BigInteger.DivRem(denominator, numerator, out BigInteger remainder);
            BigInteger d = remainder.Sign == 0 ? quotient : quotient + BigInteger.One;     // ceil(b / a), exactly
            denominators.Add(d);
            BigInteger newNumerator = numerator * d - denominator;
            denominator = denominator * d;
            numerator = newNumerator;
        }
        return denominators;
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

    /// <summary>Is the sum of 1/d over the denominators exactly a/b? (exact BigInteger arithmetic)</summary>
    private static bool SumsTo(List<BigInteger> denominators, long a, long b)
    {
        BigInteger num = BigInteger.Zero;
        BigInteger den = BigInteger.One;
        foreach (BigInteger d in denominators)
        {
            num = num * d + den;
            den = den * d;
        }
        return num * new BigInteger(b) == new BigInteger(a) * den;
    }

    private static bool StrictlyIncreasing(List<BigInteger> denominators)
    {
        for (int i = 0; i < denominators.Count; i++)
        {
            if (denominators[i].CompareTo(BigInteger.One) < 0
                || (i > 0 && denominators[i - 1].CompareTo(denominators[i]) >= 0))
            {
                return false;
            }
        }
        return true;
    }

    private static List<BigInteger> ListOf(params long[] values)
    {
        List<BigInteger> list = new List<BigInteger>();
        foreach (long v in values)
        {
            list.Add(new BigInteger(v));
        }
        return list;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<BigInteger> result = EgyptianFraction.Compute(4, 13);
        Check(1, result.SequenceEqual(ListOf(4, 18, 468)),
            $"prompt example 4/13 = 1/4 + 1/18 + 1/468 | Expected: [4, 18, 468], Got: {Fmt(result)}");

        long[][] testCases = new long[][]
        {
            new long[] { 1, 2 }, new long[] { 1, 7 },                  // 1/7 is already a unit fraction
            new long[] { 2, 3 }, new long[] { 3, 4 }, new long[] { 6, 7 },
            new long[] { 2, 4 },                                       // not in lowest terms
            new long[] { 5, 6 }, new long[] { 7, 15 },
        };
        List<List<BigInteger>> expecteds = new List<List<BigInteger>>
        {
            ListOf(2), ListOf(7), ListOf(2, 6), ListOf(2, 4), ListOf(2, 3, 42), ListOf(2),
            ListOf(2, 3), ListOf(3, 8, 120)
        };
        int number = 1;
        for (int i = 0; i < testCases.Length; i++)
        {
            number++;
            result = EgyptianFraction.Compute(testCases[i][0], testCases[i][1]);
            Check(number, result.SequenceEqual(expecteds[i]), testCases[i][0] + "/" + testCases[i][1]
                + " | Expected: " + Fmt(expecteds[i]) + ", Got: " + Fmt(result));
        }

        number++;
        result = EgyptianFraction.Compute(5, 121);
        bool hugeOk = SumsTo(result, 5, 121) && StrictlyIncreasing(result) && result.Count > 3;
        int digitCount = result[result.Count - 1].ToString(CultureInfo.InvariantCulture).Length;
        Check(number, hugeOk, "5/121 needs huge denominators; the exact sum still matches | Largest denominator has "
            + digitCount + " digits");

        number++;
        List<string> bad = new List<string>();
        for (int b = 2; b < 80; b++)
        {
            for (int a = 1; a < b; a++)
            {
                List<BigInteger> denominators = EgyptianFraction.Compute(a, b);
                if (!SumsTo(denominators, a, b) || !StrictlyIncreasing(denominators))
                {
                    bad.Add(a + "/" + b);
                }
            }
        }
        Check(number, bad.Count == 0, "every a/b with b < 80: the exact sum equals a/b and the denominators are distinct "
            + "and increasing | Bad: " + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        long[][] invalid = new long[][]
        {
            new long[] { 0, 5 }, new long[] { 5, 5 }, new long[] { 6, 5 }, new long[] { -1, 3 }
        };
        foreach (long[] pair in invalid)
        {
            number++;
            try
            {
                EgyptianFraction.Compute(pair[0], pair[1]);
                Check(number, false, pair[0] + "/" + pair[1] + " | Expected: IllegalArgumentException");
            }
            catch (ArgumentException)
            {
                Check(number, true, pair[0] + "/" + pair[1] + " raises IllegalArgumentException");
            }
        }

        return failures > 0 ? 1 : 0;
    }
}
