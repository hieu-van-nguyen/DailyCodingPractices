/*
 * This problem was asked by Zillow.
 *
 * Let's define a "sevenish" number to be one which is either a power of 7,
 * or the sum of unique powers of 7. The first few sevenish numbers are 1, 7,
 * 8, 49, and so on. Create an algorithm to find the nth sevenish number
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_math_SevenishNumbers;

public static class SevenishNumbers
{
    /// <summary>
    /// Sevenish numbers are exactly the numbers whose base-7 digits are all 0 or 1, and they are ordered like
    /// binary numbers: choosing which powers of 7 to include is choosing a subset, and subsets of
    /// {7^0, 7^1, ...} sorted by sum are in the same order as the binary numbers that mark them. So the nth
    /// sevenish number is the binary representation of n reread in base 7: n = 3 is 11 in binary, which gives
    /// 7 + 1 = 8; n = 4 is 100 and gives 49.
    ///
    /// Counting starts at 1 (the first sevenish number is 1 = 7^0). Throws ArgumentException
    /// for n &lt; 1. The result is a BigInteger because it grows like n^2.8 (about 7^63 for a 63-bit n); n itself
    /// may be any BigInteger.
    ///
    /// Time Complexity: O(log n) multiplications
    /// Space Complexity: O(1) extra big numbers
    /// </summary>
    public static BigInteger NthSevenish(BigInteger n)
    {
        if (n.Sign < 1)
        {
            throw new ArgumentException("n must be at least 1");
        }
        BigInteger result = BigInteger.Zero;
        BigInteger power = BigInteger.One;
        BigInteger seven = new BigInteger(7);
        long bitLength = n.GetBitLength();
        for (int bit = 0; bit < bitLength; bit++)
        {
            if (!(n >> bit).IsEven)
            {
                result = result + power;
            }
            power = power * seven;
        }
        return result;
    }

    public static BigInteger NthSevenish(long n)
    {
        return NthSevenish(new BigInteger(n));
    }

    /// <summary>Independent oracle: scan the integers and keep those whose base-7 digits are all 0 or 1.</summary>
    public static List<long> SevenishNumbersBruteForce(int count)
    {
        List<long> found = new List<long>();
        long candidate = 0;
        while (found.Count < count)
        {
            candidate++;
            bool allZeroOrOne = true;
            for (long rest = candidate; rest > 0; rest /= 7)
            {
                if (rest % 7 > 1)
                {
                    allZeroOrOne = false;
                    break;
                }
            }
            if (allZeroOrOne)
            {
                found.Add(candidate);
            }
        }
        return found;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] testCases =
        {
            new long[] { 1, 1 }, new long[] { 2, 7 }, new long[] { 3, 8 }, new long[] { 4, 49 },
            new long[] { 5, 50 }, new long[] { 6, 56 }, new long[] { 7, 57 }, new long[] { 8, 343 }
        };
        int number = 0;
        foreach (long[] testCase in testCases)
        {
            number++;
            BigInteger caseResult = SevenishNumbers.NthSevenish(testCase[0]);
            Check(number, caseResult.Equals(new BigInteger(testCase[1])), "n=" + testCase[0] + " | Expected: "
                    + testCase[1] + ", Got: " + caseResult.ToString(CultureInfo.InvariantCulture));
        }

        number++;
        List<long> expected = SevenishNumbers.SevenishNumbersBruteForce(100);
        List<long> result = new List<long>();
        for (int n = 1; n <= 100; n++)
        {
            result.Add((long)SevenishNumbers.NthSevenish((long)n));
        }
        string mismatch = "none";
        for (int i = 0; i < 100; i++)
        {
            if (result[i] != expected[i])
            {
                mismatch = "(" + result[i] + ", " + expected[i] + ")";
                break;
            }
        }
        Check(number, result.SequenceEqual(expected), "the first 100 match a scan of the integers | First mismatch: " + mismatch);

        number++;
        BigInteger sixtyOnes = BigInteger.Divide(BigInteger.Pow(new BigInteger(7), 60) - BigInteger.One, new BigInteger(6));
        Check(number, SevenishNumbers.NthSevenish(BigInteger.Pow(new BigInteger(2), 60) - BigInteger.One).Equals(sixtyOnes),
                "n = 2^60 - 1 is the sum of the first 60 powers of 7");

        number++;
        try
        {
            SevenishNumbers.NthSevenish(0L);
            Check(number, false, "n = 0 | Expected: ArgumentException");
        }
        catch (ArgumentException)
        {
            Check(number, true, "n = 0 raises ArgumentException");
        }

        // Java-specific: the largest long n still works (result needs BigInteger) and negative n is rejected too.
        number++;
        bool negativeRejected = false;
        try
        {
            SevenishNumbers.NthSevenish(-5L);
        }
        catch (ArgumentException)
        {
            negativeRejected = true;
        }
        BigInteger sixtyThreeOnes = BigInteger.Divide(BigInteger.Pow(new BigInteger(7), 63) - BigInteger.One, new BigInteger(6));
        Check(number, negativeRejected && SevenishNumbers.NthSevenish(long.MaxValue).Equals(sixtyThreeOnes),
                "n = -5 is rejected; n = long.MaxValue (63 one-bits) gives the sum of the first 63 powers of 7");

        return failures > 0 ? 1 : 0;
    }
}
