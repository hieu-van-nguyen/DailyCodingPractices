/*
 * This problem was asked by Jane Street.
 *
 * Given integers M and N, write a program that counts how many positive
 * integer pairs (a, b) satisfy the following conditions:
 *
 * a + b = M
 * a XOR b = N
 */

#nullable enable
using System;
using System.Globalization;
using System.Numerics;

namespace Dcp_bit_manipulation_SumAndXorPairs;

public static class SumAndXorPairs
{
    /// <summary>
    /// Counts the ordered pairs of positive integers (a, b) with a + b = M and a XOR b = N.
    ///
    /// Uses the identity a + b = (a XOR b) + 2 * (a AND b): XOR is addition without carries, and the AND bits
    /// are exactly the carries, each worth double. So a valid pair needs
    /// <code>
    ///     andPart = (M - N) / 2, a non-negative whole number, with
    ///     andPart AND N == 0   (a bit cannot be both "same" and "different").
    /// </code>
    /// Then a and b are determined bit by bit: every bit of andPart is set in both numbers, and every bit of N is
    /// set in exactly one of them. Each of the popcount(N) bits of N can go to a or to b, giving 2^popcount(N)
    /// ordered pairs (a, b) -- (1, 2) and (2, 1) count separately. These include the pair where a or b is 0, which
    /// is not positive; that happens only when andPart = 0 (then a = 0, b = N and a = N, b = 0), so two are
    /// removed in that case.
    ///
    /// M and N must be non-negative (ArgumentException otherwise). Returns the number of ordered
    /// pairs of positive integers (0 if there are none). Supported range: any non-negative long; the
    /// count is always representable as a long (at most 2^63 - 2, reached for M = N = long.MaxValue).
    ///
    /// Time Complexity: O(log M)
    /// Space Complexity: O(1)
    /// </summary>
    public static long CountPairs(long m, long n)
    {
        if (m < 0 || n < 0)
        {
            throw new ArgumentException("M and N must not be negative");
        }
        long difference = m - n;
        if (difference < 0 || difference % 2 != 0)
        {
            return 0;
        }
        long andPart = difference / 2;
        if ((andPart & n) != 0)
        {
            return 0;
        }
        int bits = BitOperations.PopCount((ulong)n);
        if (andPart != 0)
        {
            // andPart and N are disjoint non-negative longs, so N has at most 62 set bits here.
            return 1L << bits;
        }
        if (bits == 63)
        {
            return long.MaxValue - 1;               // 2^63 - 2 does not need the overflowing 1L << 63
        }
        return Math.Max((1L << bits) - 2, 0L);        // drop (0, N) and (N, 0)
    }

    /// <summary>Independent oracle: try every a from 1 to M - 1.</summary>
    public static long CountPairsByEnumeration(long m, long n)
    {
        long count = 0;
        for (long a = 1; a < m; a++)
        {
            if ((a ^ (m - a)) == n)
            {
                count++;
            }
        }
        return count;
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

        long[][] cases =
        {
            new long[] {4, 2, 2},          // (1, 3) and (3, 1)
            new long[] {10, 4, 2},         // (3, 7) and (7, 3)
            new long[] {3, 3, 2},          // (1, 2) and (2, 1)
            new long[] {2, 0, 1},          // (1, 1)
            new long[] {0, 0, 0},
            new long[] {5, 6, 0},          // M < N
            new long[] {7, 2, 0},          // odd difference
            new long[] {6, 6, 2},          // (2, 4) and (4, 2)
            new long[] {12, 4, 0},         // difference 8 -> and part 4 collides with N = 4
        };
        int number = 0;
        foreach (long[] c in cases)
        {
            number++;
            long result = SumAndXorPairs.CountPairs(c[0], c[1]);
            long oracle = SumAndXorPairs.CountPairsByEnumeration(c[0], c[1]);
            Check(number, result == c[2] && c[2] == oracle,
                    $"M={c[0]}, N={c[1]} | Expected: {c[2]}, Got: {result}, enumeration: {oracle}");
        }

        number++;
        string? firstBad = null;
        for (long m = 0; m < 160 && firstBad == null; m++)
        {
            for (long n = 0; n < 160; n++)
            {
                if (SumAndXorPairs.CountPairs(m, n) != SumAndXorPairs.CountPairsByEnumeration(m, n))
                {
                    firstBad = "(" + m + ", " + n + ")";
                    break;
                }
            }
        }
        Check(number, firstBad == null, "every 0 <= M, N < 160 matches enumerating a | Bad: " + (firstBad ?? "null"));

        number++;
        Check(number, SumAndXorPairs.CountPairs((1L << 60) + 12, 1L << 60) == 2 && SumAndXorPairs.CountPairs(1_000_000_000_000_000_000L, 0) == 1,
                "huge values need no loop (N = 2^60 with M = N + 12 gives 2 pairs; M = 10^18, N = 0 gives the single pair (5*10^17, 5*10^17))");

        number++;
        try
        {
            SumAndXorPairs.CountPairs(-1, 0);
            Check(number, false, "negative M | Expected: IllegalArgumentException");
        }
        catch (ArgumentException)
        {
            Check(number, true, "negative input raises IllegalArgumentException");
        }

        number++;
        Check(number, SumAndXorPairs.CountPairs(long.MaxValue, long.MaxValue) == long.MaxValue - 1
                        && SumAndXorPairs.CountPairs(long.MaxValue, 0) == 0
                        && SumAndXorPairs.CountPairs(long.MaxValue - 1, 0) == 1
                        && SumAndXorPairs.CountPairs(long.MaxValue, 1L << 62) == 0,
                "long extremes: M = N = Long.MAX_VALUE gives 2^63 - 2 pairs without overflow");

        return failures > 0 ? 1 : 0;
    }
}
