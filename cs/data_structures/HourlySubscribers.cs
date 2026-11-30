/*
 * This problem was asked by Twitter.
 *
 * You are given an array of length 24, where each element represents the
 * number of new subscribers during the corresponding hour. Implement a data
 * structure that efficiently supports the following:
 *
 * update(hour: int, value: int): Increment the element at index hour by
 * value.
 * query(start: int, end: int): Retrieve the number of subscribers that have
 * signed up between start and end (inclusive).
 *
 * You can assume that all values get cleared at the end of the day, and
 * that you will not be asked for start and end values that wrap around
 * midnight
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_data_structures_HourlySubscribers;

/// <summary>
/// Exact port of java.util.Random's 48-bit linear congruential generator (only the calls the tests need).
/// </summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long seedValue)
    {
        seed = (seedValue ^ 0x5DEECE66DL) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
        return (int)(seed >>> (48 - bits));
    }

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            return (int)((bound * (long)r) >> 31);
        }
        int u = r;
        r = u % bound;
        while (unchecked(u - r + m) < 0)
        {
            u = Next(31);
            r = u % bound;
        }
        return r;
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (double)(1L << 53));
    }
}

/// <summary>
/// A Fenwick (binary indexed) tree over the 24 hours. Each tree slot holds the sum of a block of hours whose size
/// is the lowest set bit of the slot's index, so both an update and a prefix sum touch only O(log 24) slots; a
/// range query is the difference of two prefix sums. For only 24 hours a plain array would also be fast, but the
/// tree keeps both operations logarithmic if the number of buckets grows (for example minutes instead of hours).
///
/// Counts are longs; arithmetic uses checked addition/subtraction, so an overflow throws ArithmeticException
/// (OverflowException is an ArithmeticException) instead of silently wrapping (the Python integers are unbounded).
///
/// Time Complexity: update(hour, value): O(log n); query(start, end): O(log n)
/// Space Complexity: O(n)
/// </summary>
public class HourlySubscribers
{
    public const int Hours = 24;

    private readonly int size;
    private long[] tree;

    public HourlySubscribers() : this(Hours)
    {
    }

    public HourlySubscribers(int hours)
    {
        this.size = hours;
        this.tree = new long[hours + 1];                // 1-based; slot 0 unused
    }

    private static long AddExact(long a, long b)
    {
        return checked(a + b);
    }

    private static long SubtractExact(long a, long b)
    {
        return checked(a - b);
    }

    /// <summary>Adds value to the given hour (0..23).</summary>
    public void Update(int hour, long value)
    {
        CheckHour(hour);
        int index = hour + 1;
        while (index <= size)
        {
            tree[index] = AddExact(tree[index], value);
            index += index & -index;
        }
    }

    /// <summary>Total subscribers for hours start..end inclusive.</summary>
    public long Query(int start, int end)
    {
        CheckHour(start);
        CheckHour(end);
        if (start > end)
        {
            throw new ArgumentException("start must not be after end (no wrapping past midnight)");
        }
        return SubtractExact(Prefix(end + 1), Prefix(start));
    }

    /// <summary>Resets every hour to 0 (the end-of-day reset).</summary>
    public void Clear()
    {
        tree = new long[size + 1];
    }

    /// <summary>Sum of the first count hours.</summary>
    private long Prefix(int count)
    {
        long total = 0;
        while (count > 0)
        {
            total = AddExact(total, tree[count]);
            count -= count & -count;
        }
        return total;
    }

    private void CheckHour(int hour)
    {
        if (hour < 0 || hour >= size)
        {
            throw new ArgumentException("hour must be between 0 and " + (size - 1));
        }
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        HourlySubscribers subs = new HourlySubscribers();
        subs.Update(3, 5);
        subs.Update(4, 2);
        subs.Update(3, 1);
        bool ok = subs.Query(3, 3) == 6 && subs.Query(3, 4) == 8 && subs.Query(0, 23) == 8 && subs.Query(5, 10) == 0;
        Check(1, ok, "updates accumulate and ranges are inclusive | Got: " + subs.Query(3, 3) + ", " + subs.Query(3, 4)
                + ", " + subs.Query(0, 23));

        subs.Update(0, 1);
        subs.Update(23, 4);
        ok = subs.Query(0, 0) == 1 && subs.Query(23, 23) == 4 && subs.Query(0, 23) == 13;
        Check(2, ok, "the first and last hours work | Got: " + subs.Query(0, 0) + ", " + subs.Query(23, 23) + ", "
                + subs.Query(0, 23));

        subs.Update(3, -2);
        Check(3, subs.Query(3, 3) == 4, "negative updates (corrections) | Expected: 4, Got: " + subs.Query(3, 3));

        subs.Clear();
        Check(4, subs.Query(0, 23) == 0, "clear() resets the whole day");

        List<string> errors = new List<string>();
        string[] names = { "hour 24", "hour -1", "query with start > end", "query past 23" };
        Action[] calls =
        {
            () => subs.Update(24, 1),
            () => subs.Update(-1, 1),
            () => subs.Query(5, 2),
            () => subs.Query(0, 24),
        };
        for (int callIndex = 0; callIndex < calls.Length; callIndex++)
        {
            try
            {
                calls[callIndex]();
                errors.Add(names[callIndex]);
            }
            catch (ArgumentException)
            {
                // rejected, as required
            }
        }
        Check(5, errors.Count == 0, "invalid hours and ranges throw ArgumentException | Not rejected: " + Fmt(errors));

        JavaRandom rng = new JavaRandom(62);
        HourlySubscribers random = new HourlySubscribers();
        long[] reference = new long[24];
        List<string> bad = new List<string>();
        for (int step = 0; step < 3000; step++)
        {
            if (rng.NextDouble() < 0.5)
            {
                int hour = rng.NextInt(24);
                int value = rng.NextInt(26) - 5;
                random.Update(hour, value);
                reference[hour] += value;
            }
            else
            {
                int start = rng.NextInt(24);
                int end = start + rng.NextInt(24 - start);
                long expected = 0;
                for (int h = start; h <= end; h++)
                {
                    expected += reference[h];
                }
                if (random.Query(start, end) != expected)
                {
                    bad.Add("(" + start + ", " + end + ")");
                }
            }
        }
        Check(6, bad.Count == 0, "3000 seeded random operations match a plain array | Bad: " + Fmt(bad));

        HourlySubscribers wide = new HourlySubscribers(1000);
        long expectedRange = 0;
        long expectedAll = 0;
        for (int bucket = 0; bucket < 1000; bucket++)
        {
            wide.Update(bucket, bucket);
            expectedAll += bucket;
            if (bucket >= 10 && bucket <= 19)
            {
                expectedRange += bucket;
            }
        }
        Check(7, wide.Query(10, 19) == expectedRange && wide.Query(0, 999) == expectedAll,
                "the same structure scales to 1000 buckets");

        // Extra Java case: values beyond the int range are fine, and a long overflow is reported, not wrapped.
        HourlySubscribers huge = new HourlySubscribers();
        huge.Update(5, 4_000_000_000L);
        huge.Update(5, 4_000_000_000L);
        bool sumOk = huge.Query(5, 5) == 8_000_000_000L;
        bool overflowThrown = false;
        try
        {
            huge.Update(5, long.MaxValue);
        }
        catch (ArithmeticException)
        {
            overflowThrown = true;
        }
        Check(8, sumOk && overflowThrown,
                "counts beyond the int range work; a long overflow throws ArithmeticException instead of wrapping");

        return failures > 0 ? 1 : 0;
    }
}
