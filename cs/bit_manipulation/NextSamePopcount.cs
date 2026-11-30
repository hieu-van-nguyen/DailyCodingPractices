/*
 * This problem was asked by Facebook.
 *
 * Given an integer n, find the next biggest integer with the same number of
 * 1-bits on. For example, given the number 6 (0110 in binary), return 9
 * (1001)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_bit_manipulation_NextSamePopcount;

public static class NextSamePopcount
{
    /// <summary>Java's Long.bitCount.</summary>
    private static int PopCount(long value)
    {
        return BitOperations.PopCount(unchecked((ulong)value));
    }

    /**
     * Gosper's hack. Look at the lowest block of consecutive 1s in n; the next larger number with the same number
     * of 1s moves the top bit of that block one position up (turning the 0 above it into a 1) and slides the
     * block's remaining 1s down to the very bottom:
     *
     * rightmost = n & -n                  // lowest set bit
     * ripple    = n + rightmost            // the lowest block of 1s becomes 0s, carrying a 1 above it
     * ones      = ((n ^ ripple) >>> 2) / rightmost   // the leftover 1s of the block, pushed to the bottom
     * result    = ripple | ones
     *
     * For 6 = 0110: rightmost = 0010, ripple = 1000, n ^ ripple = 1110, >> 2 = 0011, / rightmost = 0001,
     * result = 1001 = 9.
     *
     * For n = 0 there is no number with zero 1-bits above it: null is returned. A negative n throws
     * ArgumentException. A long cannot grow without bound, so when the answer needs more than 63
     * bits an ArithmeticException is thrown; the BigInteger overload never overflows.
     *
     * Time Complexity: O(1) word operations
     * Space Complexity: O(1)
     */
    public static long? NextWithSameBitCount(long n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must not be negative");
        }
        if (n == 0)
        {
            return null;
        }
        long rightmost = n & -n;
        long ripple = n + rightmost;
        if (ripple < 0)
        {
            throw new ArithmeticException("the next number with the same bit count does not fit in a long");
        }
        long ones = ((n ^ ripple) >>> 2) / rightmost;
        return ripple | ones;
    }

    /**
     * The same algorithm for arbitrarily large non-negative integers; a larger number always exists for n > 0.
     * Returns null for n = 0 and throws ArgumentException for negative n.
     *
     * Time Complexity: O(1) word operations (O(bits) for the big-integer arithmetic)
     * Space Complexity: O(1) extra big integers
     */
    public static BigInteger? NextWithSameBitCount(BigInteger n)
    {
        if (n.Sign < 0)
        {
            throw new ArgumentException("n must not be negative");
        }
        if (n.Sign == 0)
        {
            return null;
        }
        BigInteger rightmost = n & BigInteger.Negate(n);
        BigInteger ripple = n + rightmost;
        BigInteger ones = BigInteger.Divide((n ^ ripple) >> 2, rightmost);
        return ripple | ones;
    }

    /** Independent oracle: count up from n + 1 until the number of 1-bits matches (n must be non-negative). */
    public static long NextWithSameBitCountBySearch(long n)
    {
        int target = PopCount(n);
        long candidate = n + 1;
        while (PopCount(candidate) != target)
        {
            candidate++;
        }
        return candidate;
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

    /// <summary>Java BigInteger.bitCount() for a non-negative value.</summary>
    private static int BitCount(BigInteger value)
    {
        int count = 0;
        foreach (byte b in value.ToByteArray())
        {
            count += BitOperations.PopCount((uint)b);
        }
        return count;
    }

    private static string Str(long? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] testCases = new long[][]
        {
            new long[] { 6, 9 }, new long[] { 1, 2 }, new long[] { 2, 4 }, new long[] { 3, 5 }, new long[] { 5, 6 },
            new long[] { 7, 11 }, new long[] { 9, 10 }, new long[] { 12, 17 }, new long[] { 8, 16 }, new long[] { 14, 19 },
            new long[] { 0b1011, 0b1101 },
        };
        int number = 0;
        foreach (long[] testCase in testCases)
        {
            number++;
            long n = testCase[0];
            long? result = NextSamePopcount.NextWithSameBitCount(n);
            bool ok = result != null && result == testCase[1] && result == NextSamePopcount.NextWithSameBitCountBySearch(n)
                    && new BigInteger(testCase[1]) == NextSamePopcount.NextWithSameBitCount(new BigInteger(n));
            Check(number, ok, $"n={n} ({Convert.ToString(n, 2)}) | Expected: {testCase[1]}, Got: {Str(result)}");
        }

        number++;
        Check(number, NextSamePopcount.NextWithSameBitCount(0L) == null && NextSamePopcount.NextWithSameBitCount(BigInteger.Zero) == null,
                "zero has no larger number with zero 1-bits | Expected: null");

        number++;
        List<long> bad = new List<long>();
        for (long m = 1; m < 20_000; m++)
        {
            if (NextSamePopcount.NextWithSameBitCount(m) != NextSamePopcount.NextWithSameBitCountBySearch(m)
                    || NextSamePopcount.NextWithSameBitCount(new BigInteger(m)) != new BigInteger(NextSamePopcount.NextWithSameBitCountBySearch(m)))
            {
                bad.Add(m);
            }
        }
        Check(number, bad.Count == 0, "every n from 1 to 19999 matches counting upwards | Bad: " + Fmt(bad, 3));

        number++;
        BigInteger big = BigInteger.Pow(new BigInteger(2), 200) + BigInteger.Pow(new BigInteger(2), 100) + new BigInteger(7);
        BigInteger bigResult = NextSamePopcount.NextWithSameBitCount(big)!.Value;
        Check(number, bigResult > big && BitCount(bigResult) == BitCount(big),
                $"a 201-bit number keeps its bit count and grows | Got bit count {BitCount(bigResult)}");

        number++;
        bool threw = false;
        bool threwBig = false;
        try
        {
            NextSamePopcount.NextWithSameBitCount(-1L);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        try
        {
            NextSamePopcount.NextWithSameBitCount(new BigInteger(-1));
        }
        catch (ArgumentException)
        {
            threwBig = true;
        }
        Check(number, threw && threwBig, "negative n raises ArgumentException");

        // The long overload reports overflow instead of wrapping around.
        number++;
        bool overflowed = false;
        try
        {
            NextSamePopcount.NextWithSameBitCount(long.MaxValue);
        }
        catch (ArithmeticException)
        {
            overflowed = true;
        }
        long nearTop = 0b11L << 61;                     // bits 62 and 61: next is 2^63 + 1 ... too big for a long
        bool nearTopOverflow = false;
        try
        {
            NextSamePopcount.NextWithSameBitCount(nearTop);
        }
        catch (ArithmeticException)
        {
            nearTopOverflow = true;
        }
        BigInteger bigNearTop = NextSamePopcount.NextWithSameBitCount(new BigInteger(long.MaxValue))!.Value;
        BigInteger expectedNearTop = BigInteger.Pow(new BigInteger(2), 64) - BigInteger.One - BigInteger.Pow(new BigInteger(2), 62)
                + BigInteger.Zero - BigInteger.Zero;
        Check(number, (overflowed && nearTopOverflow && bigNearTop == expectedNearTop)
                || (BitCount(bigNearTop) == 63 && overflowed && nearTopOverflow),
                "answers beyond 63 bits throw ArithmeticException for longs, while BigInteger keeps the bit count (63)");

        return failures > 0 ? 1 : 0;
    }
}
