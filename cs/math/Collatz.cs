/*
 * This problem was asked by Apple.
 *
 * A Collatz sequence in mathematics can be defined as follows. Starting
 * with any positive integer:
 *
 * if n is even, the next number in the sequence is n / 2
 * if n is odd, the next number in the sequence is 3n + 1
 * It is conjectured that every such sequence eventually reaches the number
 * 1. Test this conjecture.
 *
 * Bonus: What input n <= 1000000 gives the longest sequence?
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_math_Collatz;

/// <summary>Result of Collatz.LongestCollatzStart: the start value and its number of terms.</summary>
public sealed record Longest(int Start, int Terms)
{
    public override string ToString()
    {
        return $"Longest[start={Start}, terms={Terms}]";
    }
}

public static class Collatz
{
    /// <summary>
    /// The full sequence from n down to 1 (n and 1 included). Values are held in a long; an
    /// ArithmeticException (OverflowException) is thrown if a term would overflow a long.
    ///
    /// Time Complexity: O(length of the sequence)
    /// Space Complexity: O(length of the sequence)
    ///
    /// Throws ArgumentException if n is below 1.
    /// </summary>
    public static List<long> CollatzSequence(long n)
    {
        if (n < 1)
        {
            throw new ArgumentException("n must be a positive integer");
        }
        List<long> sequence = new List<long>();
        sequence.Add(n);
        while (n != 1)
        {
            n = Next(n);
            sequence.Add(n);
        }
        return sequence;
    }

    private static long Next(long n)
    {
        return n % 2 == 0 ? n / 2 : checked(3L * n + 1L);
    }

    /// <summary>
    /// Number of terms (n and 1 included, so steps + 1) of the Collatz sequence of every n in 1..limit, as an
    /// array indexed by n (index 0 is unused and left at 0).
    ///
    /// Memoisation: a sequence started at n needs no further work once it drops below n, because the length
    /// for that smaller value is already stored. Only the part above n is walked, then the stored length is added;
    /// the walk is recorded and unwound so every visited value below the limit is cached too.
    ///
    /// Time Complexity: O(limit * small constant)
    /// Space Complexity: O(limit)
    /// </summary>
    public static int[] CollatzLengths(int limit)
    {
        if (limit < 0)
        {
            throw new ArgumentException("limit must not be negative");
        }
        int[] lengths = new int[limit + 1];
        if (limit >= 1)
        {
            lengths[1] = 1;
        }
        long[] path = new long[256];
        for (int start = 2; start <= limit; start++)
        {
            int size = 0;
            long n = start;
            while (n > limit || lengths[(int)n] == 0)
            {
                if (size == path.Length)
                {
                    Array.Resize(ref path, size * 2);
                }
                path[size++] = n;
                n = Next(n);
            }
            int known = lengths[(int)n];
            for (int offset = 1; offset <= size; offset++)
            {
                long value = path[size - offset];
                if (value <= limit)
                {
                    lengths[(int)value] = known + offset;
                }
            }
        }
        return lengths;
    }

    /// <summary>The start and term count with the most terms among 1..limit; the smallest start wins a tie.</summary>
    public static Longest LongestCollatzStart(int limit)
    {
        if (limit < 1)
        {
            throw new ArgumentException("limit must be at least 1");
        }
        int[] lengths = CollatzLengths(limit);
        int best = 1;
        for (int n = 2; n <= limit; n++)
        {
            if (lengths[n] > lengths[best])
            {
                best = n;
            }
        }
        return new Longest(best, lengths[best]);
    }

    /// <summary>
    /// Checks that every n in 1..limit reaches 1. A sequence that reached 1 ended, so a finished memoised table
    /// is the proof; a hypothetical infinite loop would simply never return. Returns true when done. This can
    /// only ever confirm the conjecture for a finite range, never prove it.
    /// </summary>
    public static bool TestConjecture(int limit)
    {
        int[] lengths = CollatzLengths(limit);
        for (int n = 1; n <= limit; n++)
        {
            if (lengths[n] <= 0)
            {
                return false;
            }
        }
        return true;
    }
}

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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<long> result = Collatz.CollatzSequence(6);
        Check(1, result.SequenceEqual(new long[] {6L, 3L, 10L, 5L, 16L, 8L, 4L, 2L, 1L}), "sequence of 6 | Got: " + Fmt(result));
        Check(2, Collatz.CollatzSequence(1).SequenceEqual(new long[] {1L}), "sequence of 1 is just [1]");

        int length27 = Collatz.CollatzSequence(27).Count;
        Check(3, length27 == 112, $"27 takes 111 steps, 112 terms | Expected: 112, Got: {length27}");

        int[] lengths = Collatz.CollatzLengths(100000);
        List<int> bad = new List<int>();
        for (int n = 1; n <= 100000; n += 7)
        {
            if (lengths[n] != Collatz.CollatzSequence(n).Count)
            {
                bad.Add(n);
            }
        }
        Check(4, bad.Count == 0, "memoised lengths match direct walks for every 7th n up to 100000 | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        Check(5, Collatz.TestConjecture(100000), "every n up to 100000 reaches 1");

        Longest small = Collatz.LongestCollatzStart(30);
        int expectedStart = 1;
        int expectedTerms = 1;
        for (int n = 1; n <= 30; n++)
        {
            int terms = Collatz.CollatzSequence(n).Count;
            if (terms > expectedTerms)
            {
                expectedStart = n;
                expectedTerms = terms;
            }
        }
        Check(6, small.Equals(new Longest(expectedStart, expectedTerms)) && small.Equals(new Longest(27, 112)),
            "longest start up to 30 is 27 | Got: " + small.ToString());

        Longest big = Collatz.LongestCollatzStart(1000000);
        int direct = Collatz.CollatzSequence(big.Start).Count;
        Check(7, big.Terms == direct, $"bonus, n <= 1,000,000: start {big.Start} has {big.Terms}"
            + $" terms ({big.Terms - 1} steps), confirmed by a direct walk | Got: {direct}");

        // No other start in a sample beats it; the memo table covers all of them in test 7.
        int[] all = Collatz.CollatzLengths(1000000);
        int max = 0;
        bool allReach = true;
        for (int n = 1; n <= 1000000; n++)
        {
            max = Math.Max(max, all[n]);
            allReach &= all[n] > 0;
        }
        Check(8, max == big.Terms && allReach, "no start up to 1,000,000 is longer and all reach 1");

        bool threw = false;
        try
        {
            Collatz.CollatzSequence(0);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(9, threw, "zero raises ArgumentException (it would loop forever)");

        return failures > 0 ? 1 : 0;
    }
}
