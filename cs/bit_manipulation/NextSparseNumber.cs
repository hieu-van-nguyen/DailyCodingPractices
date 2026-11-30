/*
 * This problem was asked by Oracle.
 *
 * We say a number is sparse if there are no adjacent ones in its binary
 * representation. For example, 21 (10101) is sparse, but 22 (10110) is not.
 * For a given input N, find the smallest sparse number greater than or equal
 * to N.
 *
 * Do this in faster than O(N log N) time
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_bit_manipulation_NextSparseNumber;

public static class NextSparseNumber
{
    /// <summary>
    /// Find the highest pair of adjacent 1s, at bits i + 1 and i. Every number from n up to the next multiple of
    /// 2^(i + 2) still contains that pair (the bits above are unchanged and the pair itself can only be cleared by
    /// carrying out of bit i + 1), so nothing in that range can be sparse; jump straight to the multiple by
    /// clearing all bits below i + 2 and adding 1 at bit i + 2. The carry may create a new adjacent pair higher
    /// up, so repeat. Each round moves the highest violation up by at least one bit, so there are at most about
    /// log2(n) rounds, each O(log n): O(log^2 n) overall, far faster than testing every number.
    ///
    /// A negative n throws ArgumentException. The largest sparse long is 0x5555555555555555, so
    /// for n above that the answer (2^63) does not fit and an ArithmeticException is thrown; the
    /// BigInteger overload has no such limit.
    ///
    /// Time Complexity: O(log^2 n)
    /// Space Complexity: O(1)
    /// </summary>
    public static long NextSparse(long n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }

        while (true)
        {
            long pair = n & (n >> 1);               // bit i is set where bits i and i + 1 are both 1
            if (pair == 0)
            {
                return n;
            }
            int i = 63 - BitOperations.LeadingZeroCount((ulong)pair);        // highest such position
            int shift = i + 2;
            long next = ((n >> shift) + 1) << shift;
            if (next < 0)
            {
                throw new ArithmeticException("the next sparse number does not fit in a long");
            }
            n = next;
        }
    }

    /// <summary>The same algorithm for arbitrarily large non-negative integers.</summary>
    public static BigInteger NextSparse(BigInteger n)
    {
        if (n.Sign < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }

        while (true)
        {
            BigInteger pair = n & (n >> 1);
            if (pair.Sign == 0)
            {
                return n;
            }
            int shift = (int)pair.GetBitLength() + 1;                  // highest position i is bitLength - 1, shift = i + 2
            n = ((n >> shift) + BigInteger.One) << shift;
        }
    }

    public static bool IsSparse(long n)
    {
        return (n & (n >> 1)) == 0;
    }

    public static bool IsSparse(BigInteger n)
    {
        return (n & (n >> 1)).Sign == 0;
    }

    /// <summary>Independent oracle: test n, n + 1, ... in turn (the slow way the prompt wants to avoid).</summary>
    public static long NextSparseBruteForce(long n)
    {
        while (Convert.ToString(n, 2).Contains("11", StringComparison.Ordinal))        // "11" occurs in the text of the binary form
        {
            n++;
        }
        return n;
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

    private static string FmtList(List<long> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] testCases =
        {
            new long[] {21, 21},            // 10101 already sparse
            new long[] {22, 32},            // 10110 -> next sparse is 100000
            new long[] {0, 0},
            new long[] {1, 1},
            new long[] {2, 2},
            new long[] {3, 4},              // 11 -> 100
            new long[] {6, 8},              // 110 -> 1000
            new long[] {11, 16},            // 1011
            new long[] {12, 16},            // 1100
            new long[] {38, 40},            // 100110 -> 101000
            new long[] {44, 64},            // 101100 -> 1000000 (the carry makes a new 11 on the way)
            new long[] {1L << 40, 1L << 40},
            new long[] {(1L << 40) - 1, 1L << 40},   // forty 1s
        };

        int number = 0;
        foreach (long[] testCase in testCases)
        {
            number++;
            long result = NextSparseNumber.NextSparse(testCase[0]);
            BigInteger bigResult = NextSparseNumber.NextSparse(new BigInteger(testCase[0]));
            Check(number, result == testCase[1] && NextSparseNumber.IsSparse(result) && bigResult == new BigInteger(testCase[1]),
                    $"n={testCase[0]} | Expected: {testCase[1]}, Got: {result}");
        }

        number++;
        List<long> bad = new List<long>();
        for (long n = 0; n < 40000; n++)
        {
            if (NextSparseNumber.NextSparse(n) != NextSparseNumber.NextSparseBruteForce(n)
                || NextSparseNumber.NextSparse(new BigInteger(n)) != new BigInteger(NextSparseNumber.NextSparseBruteForce(n)))
            {
                bad.Add(n);
            }
        }
        Check(number, bad.Count == 0, "0..39999 match the incrementing oracle | Bad: " + FmtList(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        BigInteger big = (BigInteger.One << 200) - BigInteger.One;
        BigInteger hugeResult = NextSparseNumber.NextSparse(big);
        Check(number, hugeResult == (BigInteger.One << 200) && NextSparseNumber.IsSparse(hugeResult),
                "a 200-bit input is handled instantly without scanning");

        number++;
        bool threw = false;
        bool threwBig = false;
        try
        {
            NextSparseNumber.NextSparse(-1L);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        try
        {
            NextSparseNumber.NextSparse(new BigInteger(-1));
        }
        catch (ArgumentException)
        {
            threwBig = true;
        }
        Check(number, threw && threwBig, "negative input raises IllegalArgumentException");

        // Java-specific: the long overload stops at the largest sparse long and reports overflow beyond it.
        number++;
        long largestSparse = 0x5555555555555555L;
        bool overflowed = false;
        try
        {
            NextSparseNumber.NextSparse(largestSparse + 1);
        }
        catch (ArithmeticException)
        {
            overflowed = true;
        }
        BigInteger beyond = NextSparseNumber.NextSparse(new BigInteger(largestSparse + 1));
        Check(number, NextSparseNumber.NextSparse(largestSparse) == largestSparse && overflowed && beyond == (BigInteger.One << 63),
                "0x5555555555555555 is its own answer; one more needs 2^63, which throws ArithmeticException for longs");

        return failures > 0 ? 1 : 0;
    }
}
