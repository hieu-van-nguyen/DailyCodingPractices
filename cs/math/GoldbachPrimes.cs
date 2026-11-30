/*
 * This problem was asked by Alibaba.
 *
 * Given an even number (greater than 2), return two prime numbers whose sum
 * will be equal to the given number.
 *
 * A solution will always exist. See Goldbach's conjecture.
 *
 * Example:
 *
 * Input: 4
 * Output: 2 + 2 = 4
 *
 * If there are more than one solution possible, return the
 * lexicographically smaller solution.
 *
 * If [a, b] is one solution with a <= b, and [c, d] is another solution
 * with c <= d, then
 *
 * [a, b] < [c, d]
 *
 * If a < c OR a==c AND b < d.
 */

#nullable enable

using System;
using System.Globalization;
using System.Linq;

namespace Dcp_math_GoldbachPrimes;

public static class GoldbachPrimes
{
    /**
     * Trial-division primality test (odd divisors up to the square root).
     *
     * Time Complexity: O(sqrt(n))
     * Space Complexity: O(1)
     */
    public static bool IsPrime(long n)
    {
        if (n < 2)
        {
            return false;
        }
        if (n % 2 == 0)
        {
            return n == 2;
        }
        for (long divisor = 3; divisor * divisor <= n; divisor += 2)
        {
            if (n % divisor == 0)
            {
                return false;
            }
        }
        return true;
    }

    /**
     * Iterate the smaller addend a upward from 2; the first a for which both a and n - a are prime is,
     * by construction, the lexicographically smallest pair (smallest a wins, and b = n - a is then forced).
     *
     * Returns {a, n - a}, or null if no pair exists (unreachable if Goldbach's conjecture holds for n).
     * Throws ArgumentException if n is not an even number greater than 2.
     *
     * Time Complexity: O(n * sqrt(n)) worst case (trial-division primality)
     * Space Complexity: O(1)
     */
    public static long[]? GoldbachPair(long n)
    {
        if (n <= 2 || n % 2 != 0)
        {
            throw new ArgumentException("n must be an even number greater than 2");
        }

        for (long a = 2; a <= n / 2; a++)
        {
            if (IsPrime(a) && IsPrime(n - a))
            {
                return new long[] { a, n - a };
            }
        }

        return null;  // unreachable if Goldbach's conjecture holds for n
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

    /// <summary>Like Java's Arrays.toString for a long array (null prints as "null").</summary>
    private static string FmtLongs(long[]? values)
    {
        return values == null ? "null" : "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] testCases = new long[][]
        {
            new long[] { 4, 2, 2 },
            new long[] { 6, 3, 3 },
            new long[] { 10, 3, 7 },      // lexicographically smaller than (5, 5)
            new long[] { 28, 5, 23 },
            new long[] { 98, 19, 79 },
            new long[] { 100, 3, 97 },
        };

        int number = 0;
        foreach (long[] testCase in testCases)
        {
            number++;
            long[] expected = new long[] { testCase[1], testCase[2] };
            long[]? result = GoldbachPrimes.GoldbachPair(testCase[0]);
            Check(number, result != null && result.SequenceEqual(expected), "goldbachPair(" + testCase[0] + ") | Expected: "
                + FmtLongs(expected) + ", Got: " + FmtLongs(result));
        }

        foreach (long bad in new long[] { 2, 7 })
        {
            number++;
            bool raised = false;
            try
            {
                GoldbachPrimes.GoldbachPair(bad);
            }
            catch (ArgumentException)
            {
                raised = true;
            }
            Check(number, raised, "goldbachPair(" + bad + ") raises IllegalArgumentException");
        }

        return failures > 0 ? 1 : 0;
    }
}
