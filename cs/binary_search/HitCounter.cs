/*
 * This question was asked by Riot Games.
 *
 * Design and implement a HitCounter class that keeps track of requests (or
 * hits). It should support the following operations:
 *
 * record(timestamp): records a hit that happened at timestamp
 * total(): returns the total number of hits recorded
 * range(lower, upper): returns the number of hits that occurred between
 * timestamps lower and upper (inclusive)
 * Follow-up: What if our system has limited memory
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_binary_search_HitCounter;

public class HitCounter
{
    private long[] timestamps = new long[16];
    private int size = 0;

    /// <summary>
    /// Hits are kept in a sorted array of timestamps. Timestamps normally arrive in order, so Record() is an
    /// amortized O(1) append; an out-of-order timestamp is placed with a binary-search insertion so the array
    /// stays sorted. Range(lower, upper) is then two binary searches: the number of timestamps &lt;= upper minus
    /// the number &lt; lower.
    ///
    /// Limited-memory follow-up (not implemented here): store counts per time bucket (e.g. one counter per
    /// second/minute) instead of one entry per hit, and drop buckets older than the retention window. Memory
    /// becomes proportional to the window length, at the cost of Range() answers being exact only at bucket
    /// boundaries.
    ///
    /// Time Complexity: Record O(1) amortized (O(n) if out of order), Total O(1), Range O(log n)
    /// Space Complexity: O(n)
    /// </summary>
    public HitCounter()
    {
    }

    /// <summary>Records a hit that happened at the given timestamp.</summary>
    public void Record(long timestamp)
    {
        if (size == timestamps.Length)
        {
            Array.Resize(ref timestamps, size + size);
        }
        if (size > 0 && timestamp < timestamps[size - 1])
        {
            int at = BisectRight(timestamp);
            Array.Copy(timestamps, at, timestamps, at + 1, size - at);
            timestamps[at] = timestamp;
        }
        else
        {
            timestamps[size] = timestamp;
        }
        size++;
    }

    /// <summary>Returns the total number of hits recorded.</summary>
    public int Total()
    {
        return size;
    }

    /// <summary>Returns the number of hits between lower and upper (both inclusive); 0 when lower is above upper.</summary>
    public int Range(long lower, long upper)
    {
        if (lower > upper)
        {
            return 0;
        }
        return BisectRight(upper) - BisectLeft(lower);
    }

    /// <summary>Number of timestamps strictly less than value.</summary>
    private int BisectLeft(long value)
    {
        int low = 0;
        int high = size;
        while (low < high)
        {
            int mid = low + (high - low) / 2;
            if (timestamps[mid] < value)
            {
                low = mid + 1;
            }
            else
            {
                high = mid;
            }
        }
        return low;
    }

    /// <summary>Number of timestamps less than or equal to value.</summary>
    private int BisectRight(long value)
    {
        int low = 0;
        int high = size;
        while (low < high)
        {
            int mid = low + (high - low) / 2;
            if (value < timestamps[mid])
            {
                high = mid;
            }
            else
            {
                low = mid + 1;
            }
        }
        return low;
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

        HitCounter counter = new HitCounter();
        Check(1, counter.Total() == 0 && counter.Range(0, 100) == 0, "empty counter");

        foreach (long t in new long[] { 1, 2, 2, 5, 9, 9, 9, 20 })
        {
            counter.Record(t);
        }

        Check(2, counter.Total() == 8, "total after 8 hits | Expected: 8, Got: " + counter.Total());

        long[][] cases =
        {
            new long[] { 2, 9, 6 },
            new long[] { 3, 8, 1 },
            new long[] { 10, 19, 0 },
            new long[] { 0, 100, 8 },
            new long[] { 9, 9, 3 },
            new long[] { 20, 20, 1 },
            new long[] { 9, 2, 0 },
        };
        string[] names =
        {
            "both ends inclusive, duplicates counted",
            "only the hit at 5",
            "empty window between hits",
            "window covering everything",
            "single-timestamp window",
            "last timestamp",
            "lower > upper",
        };
        int testNumber = 2;
        for (int i = 0; i < cases.Length; i++)
        {
            testNumber++;
            int result = counter.Range(cases[i][0], cases[i][1]);
            Check(testNumber, result == cases[i][2], "range(" + cases[i][0] + ", " + cases[i][1] + ") " + names[i]
                    + " | Expected: " + cases[i][2] + ", Got: " + result);
        }

        // Out-of-order arrival must not break later range queries.
        testNumber++;
        counter.Record(4);
        bool ok = counter.Total() == 9 && counter.Range(3, 5) == 2 && counter.Range(2, 9) == 7;
        Check(testNumber, ok, "out-of-order record(4) keeps ranges correct");

        return failures > 0 ? 1 : 0;
    }
}
