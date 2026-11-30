/*
 * This problem was asked by Stripe.
 *
 * Given an integer n, return the length of the longest consecutive run of
 * 1s in its binary representation.
 *
 * For example, given 156, you should return 3
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_bit_manipulation_LongestRunOfOnes;

public static class LongestRunOfOnes
{
    /// <summary>Java's BigInteger.bitLength(): bits needed excluding the sign bit.</summary>
    private static int BitLength(BigInteger n)
    {
        return (int)n.GetBitLength();
    }

    /// <summary>Java's BigInteger.testBit for a non-negative value.</summary>
    private static bool TestBit(BigInteger n, int bit)
    {
        return !(n >> bit).IsEven;
    }

    /**
     * 156 is 10011100 in binary. The trick: n & (n << 1) shortens every run of 1s by one, because each 1
     * survives only if the bit to its right (after the shift) is also 1. Repeating until n is 0 therefore takes as
     * many rounds as the longest run is long, with no per-bit scanning.
     *
     * Supports every non-negative long. A negative n throws ArgumentException (Python integers
     * have no fixed width, so a negative number's binary form is infinite; two's complement form would
     * give a different, width-dependent answer). Use the BigInteger overload for larger values.
     *
     * (Java's longestRunOfOnes is named Compute here: a member may not share its enclosing type's name.)
     *
     * Time Complexity: O(L) for a longest run of length L, at most O(log n)
     * Space Complexity: O(1)
     */
    public static int Compute(long n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }

        int rounds = 0;
        while (n != 0)
        {
            n &= n << 1;
            rounds++;
        }
        return rounds;
    }

    /** The same algorithm for arbitrarily large non-negative integers. */
    public static int Compute(BigInteger n)
    {
        if (n.Sign < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }

        int rounds = 0;
        while (n.Sign != 0)
        {
            n = n & (n << 1);
            rounds++;
        }
        return rounds;
    }

    /** Independent oracle: walk the bits, tracking the current and best run (n must be non-negative). */
    public static int LongestRunOfOnesByScanning(long n)
    {
        int best = 0;
        int current = 0;
        while (n != 0)
        {
            if ((n & 1) != 0)
            {
                current++;
                best = Math.Max(best, current);
            }
            else
            {
                current = 0;
            }
            n >>>= 1;
        }
        return best;
    }

    /** Independent oracle for BigInteger values (n must be non-negative). */
    public static int LongestRunOfOnesByScanning(BigInteger n)
    {
        int best = 0;
        int current = 0;
        int bits = BitLength(n);
        for (int bit = 0; bit < bits; bit++)
        {
            if (TestBit(n, bit))
            {
                current++;
                best = Math.Max(best, current);
            }
            else
            {
                current = 0;
            }
        }
        return best;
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

    /// <summary>Java List.toString() of the first limit elements (like subList(0, min(limit, size))).</summary>
    private static string Fmt(List<long> items, int limit)
    {
        return "[" + string.Join(", ", items.Take(limit).Select(x => x.ToString(CultureInfo.InvariantCulture))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] testCases = new long[][]
        {
            new long[] { 156, 3 },          // 10011100
            new long[] { 0, 0 },
            new long[] { 1, 1 },
            new long[] { 2, 1 },            // 10
            new long[] { 7, 3 },
            new long[] { 8, 1 },
            new long[] { 255, 8 },
            new long[] { 256, 1 },
            new long[] { 0b1011101111L, 4 },
            new long[] { 0b110111011111L, 5 },
        };

        int number = 0;
        foreach (long[] testCase in testCases)
        {
            number++;
            long n = testCase[0];
            int result = LongestRunOfOnes.Compute(n);
            Check(number, result == testCase[1] && LongestRunOfOnes.Compute(new BigInteger(n)) == result,
                    $"n={n} ({Convert.ToString(n, 2)}) | Expected: {testCase[1]}, Got: {result}");
        }

        number++;
        BigInteger hundredOnes = (BigInteger.One << 100) - BigInteger.One;   // one hundred 1s
        int hundredResult = LongestRunOfOnes.Compute(hundredOnes);
        Check(number, hundredResult == 100 && LongestRunOfOnes.LongestRunOfOnesByScanning(hundredOnes) == 100,
                $"n=2^100-1 (one hundred 1s, BigInteger overload) | Expected: 100, Got: {hundredResult}");

        number++;
        List<long> bad = new List<long>();
        for (long m = 0; m < 50000; m++)
        {
            if (LongestRunOfOnes.Compute(m) != LongestRunOfOnes.LongestRunOfOnesByScanning(m)
                    || LongestRunOfOnes.Compute(new BigInteger(m)) != LongestRunOfOnes.LongestRunOfOnesByScanning(new BigInteger(m)))
            {
                bad.Add(m);
            }
        }
        Check(number, bad.Count == 0, "0..49999 match the bit-scanning oracle | Bad: " + Fmt(bad, 3));

        number++;
        bool threw = false;
        bool threwBig = false;
        try
        {
            LongestRunOfOnes.Compute(-1L);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        try
        {
            LongestRunOfOnes.Compute(new BigInteger(-1));
        }
        catch (ArgumentException)
        {
            threwBig = true;
        }
        Check(number, threw && threwBig, "negative input raises ArgumentException");

        // The full 63-bit range of long, where a naive left shift could lose the top bit.
        number++;
        Check(number, LongestRunOfOnes.Compute(long.MaxValue) == 63 && LongestRunOfOnes.Compute(1L << 62) == 1
                && LongestRunOfOnes.Compute(long.MaxValue - (1L << 31)) == 31,
                "long.MaxValue has a run of 63; a hole at bit 31 leaves 31");

        return failures > 0 ? 1 : 0;
    }
}
