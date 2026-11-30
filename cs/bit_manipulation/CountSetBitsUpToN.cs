/*
 * This problem was asked by Pivotal.
 *
 * Write an algorithm that finds the total number of set bits in all integers
 * between 1 and N
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_bit_manipulation_CountSetBitsUpToN;

public static class CountSetBitsUpToN
{
    /// <summary>Java's BigInteger.bitLength(): bits needed excluding the sign bit.</summary>
    private static int BitLength(BigInteger n)
    {
        return (int)n.GetBitLength();
    }

    /**
     * Counts bit by bit instead of integer by integer. Bit i of the numbers 0, 1, 2, ... is a repeating pattern of
     * 2^i zeros followed by 2^i ones (period 2^(i+1)). Among the n + 1 numbers 0..n:
     * - each COMPLETE period contributes 2^i ones;
     * - the final partial period of r = (n + 1) mod 2^(i+1) numbers contributes max(0, r - 2^i) ones (its
     *   first 2^i are zeros).
     * Summing over every bit position up to the highest set bit of n gives the total. Zero has no set bits, so
     * 0..n and 1..n agree.
     *
     * N = 0 gives 0; a negative N throws ArgumentException. The total grows like
     * N * log2(N) / 2, which overflows a long for N close to 2^63, so the result is a BigInteger and N may
     * be arbitrarily large.
     *
     * Time Complexity: O(log N) big-integer steps
     * Space Complexity: O(1)
     */
    public static BigInteger CountSetBitsUpTo(BigInteger n)
    {
        if (n.Sign < 0)
        {
            throw new ArgumentException("N must not be negative");
        }
        BigInteger total = BigInteger.Zero;
        BigInteger count = n + BigInteger.One;
        int bits = BitLength(n);
        for (int bit = 0; bit < bits; bit++)
        {
            BigInteger half = BigInteger.One << bit;
            BigInteger period = half << 1;
            BigInteger remainder;
            BigInteger quotient = BigInteger.DivRem(count, period, out remainder);
            total = total + quotient * half + BigInteger.Max(remainder - half, BigInteger.Zero);
        }
        return total;
    }

    /**
     * Convenience overload for a long N (0 to 2^63 - 1). The total is returned as a long, so an
     * OverflowException (an ArithmeticException) is thrown when it does not fit (N above about 2^57); use the
     * BigInteger overload for such values. A negative N throws ArgumentException.
     *
     * Time Complexity: O(log N)
     * Space Complexity: O(1)
     */
    public static long CountSetBitsUpTo(long n)
    {
        BigInteger total = CountSetBitsUpTo(new BigInteger(n));
        if (total > long.MaxValue || total < long.MinValue)
        {
            throw new OverflowException("BigInteger out of long range");
        }
        return (long)total;
    }

    /**
     * Independent oracle for huge N. With 2^k <= n < 2^(k+1): the numbers below 2^k hold k * 2^(k-1) set bits in
     * total, the numbers 2^k..n each carry the top bit (n - 2^k + 1 of them), and the rest of their bits are those
     * of 0..(n - 2^k).
     *
     * Time Complexity: O(log N) recursion levels, one per set bit of N
     * Space Complexity: O(log N)
     */
    public static BigInteger CountSetBitsByRecurrence(BigInteger n)
    {
        if (n.Sign == 0)
        {
            return BigInteger.Zero;
        }
        int k = BitLength(n) - 1;
        BigInteger power = BigInteger.One << k;
        return new BigInteger(k) * (power >> 1)
                + (n - power + BigInteger.One)
                + CountSetBitsByRecurrence(n - power);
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
    private static string Fmt<T>(List<T> items, int limit)
    {
        return "[" + string.Join(", ", items.Take(limit).Select(x => Convert.ToString(x, CultureInfo.InvariantCulture))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] testCases = new long[][]
        {
            new long[] { 0, 0 }, new long[] { 1, 1 }, new long[] { 2, 2 }, new long[] { 3, 4 }, new long[] { 4, 5 },
            new long[] { 7, 12 }, new long[] { 8, 13 }, new long[] { 10, 17 }, new long[] { 15, 32 }, new long[] { 16, 33 },
        };
        int number = 0;
        foreach (long[] testCase in testCases)
        {
            number++;
            long result = CountSetBitsUpToN.CountSetBitsUpTo(testCase[0]);
            Check(number, result == testCase[1], $"N={testCase[0]} | Expected: {testCase[1]}, Got: {result}");
        }

        number++;
        long running = 0;
        List<long> bad = new List<long>();
        for (long n = 0; n < 70_000; n++)
        {
            running += BitOperations.PopCount(unchecked((ulong)n));
            if (CountSetBitsUpToN.CountSetBitsUpTo(n) != running)
            {
                bad.Add(n);
            }
        }
        Check(number, bad.Count == 0,
                "every N from 0 to 69999 equals the running total of Long.bitCount(i) | Bad: " + Fmt(bad, 3));

        number++;
        BigInteger two = new BigInteger(2);
        BigInteger ten = new BigInteger(10);
        BigInteger[] huge = new BigInteger[]
        {
            BigInteger.Pow(two, 20) - BigInteger.One, BigInteger.Pow(two, 20), BigInteger.Pow(two, 40) + new BigInteger(12345),
            BigInteger.Pow(ten, 12), BigInteger.Pow(ten, 18), BigInteger.Pow(two, 64) - BigInteger.One,
            new BigInteger(3) * BigInteger.Pow(ten, 30),
        };
        List<BigInteger> badHuge = new List<BigInteger>();
        foreach (BigInteger hugeN in huge)
        {
            if (CountSetBitsUpToN.CountSetBitsUpTo(hugeN) != CountSetBitsUpToN.CountSetBitsByRecurrence(hugeN))
            {
                badHuge.Add(hugeN);
            }
        }
        Check(number, badHuge.Count == 0, "huge N (up to 3 * 10^30) matches the independent recurrence | Bad: " + Fmt(badHuge, badHuge.Count));

        number++;
        bool ok = true;
        for (int k = 1; k < 64; k++)
        {
            BigInteger expected = new BigInteger(k) * BigInteger.Pow(two, k - 1);
            ok &= CountSetBitsUpToN.CountSetBitsUpTo(BigInteger.Pow(two, k) - BigInteger.One) == expected;
        }
        Check(number, ok, "for N = 2^k - 1 the total is exactly k * 2^(k-1)");

        number++;
        bool threwLong = false;
        bool threwBig = false;
        try
        {
            CountSetBitsUpToN.CountSetBitsUpTo(-1L);
        }
        catch (ArgumentException)
        {
            threwLong = true;
        }
        try
        {
            CountSetBitsUpToN.CountSetBitsUpTo(new BigInteger(-1));
        }
        catch (ArgumentException)
        {
            threwBig = true;
        }
        Check(number, threwLong && threwBig, "negative N raises ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
