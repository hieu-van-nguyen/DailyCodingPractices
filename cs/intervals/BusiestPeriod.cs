/*
 * This problem was asked by Amazon.
 *
 * You are given a list of data entries that represent entries and exits of
 * groups of people into a building. An entry looks like this:
 *
 * {"timestamp": 1526579928, count: 3, "type": "enter"}
 *
 * This means 3 people entered the building. An exit looks like this:
 *
 * {"timestamp": 1526580382, count: 2, "type": "exit"}
 *
 * This means that 2 people exited the building. timestamp is in Unix time.
 *
 * Find the busiest period in the building, that is, the time with the most
 * people in the building. Return it as a pair of (start, end) timestamps.
 * You can assume the building always starts off and ends up empty, i.e.
 * with 0 people inside.
 *
 * (The prompt's example writes `count` without quotes; the key is "count"
 * in the data used here. In C# each entry is an Entry record with the
 * fields Timestamp, Count and Type.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_intervals_BusiestPeriod;

public static class BusiestPeriod
{
    /// <summary>One data entry: Type is "enter" or "exit" (anything other than "enter" counts as an exit).</summary>
    public record Entry(long Timestamp, long Count, string Type);

    /// <summary>
    /// Sweep line. Events are grouped by timestamp and sorted; after applying every event at one timestamp
    /// the occupancy is constant until the next timestamp, so that interval [timestamp, next_timestamp) is a
    /// candidate. Grouping matters: if people exit and others enter at the same instant, only the net change
    /// counts, so a momentary enters-first peak that never really existed is not reported.
    ///
    /// Returns {start, end} of the first period (earliest) that holds the maximum occupancy, or null for no
    /// entries. The input need not be sorted and is not modified.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static long[]? Compute(List<Entry> entries)
    {
        if (entries.Count == 0)
        {
            return null;
        }

        SortedDictionary<long, long> netChange = new SortedDictionary<long, long>();
        foreach (Entry entry in entries)
        {
            long delta = entry.Type == "enter" ? entry.Count : -entry.Count;
            netChange.TryGetValue(entry.Timestamp, out long current);
            netChange[entry.Timestamp] = checked(current + delta);
        }

        List<long> timestamps = netChange.Keys.ToList();
        long occupancy = 0;
        long bestCount = -1;
        long[]? bestPeriod = null;
        for (int i = 0; i < timestamps.Count - 1; i++)
        {
            long timestamp = timestamps[i];
            occupancy += netChange[timestamp];
            if (occupancy > bestCount)
            {
                bestCount = occupancy;
                bestPeriod = new long[] { timestamp, timestamps[i + 1] };
            }
        }
        return bestPeriod;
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

    private static BusiestPeriod.Entry Enter(long ts, long count)
    {
        return new BusiestPeriod.Entry(ts, count, "enter");
    }

    private static BusiestPeriod.Entry Leave(long ts, long count)
    {
        return new BusiestPeriod.Entry(ts, count, "exit");
    }

    private static bool SameArray(long[]? actual, long[] expected)
    {
        return actual != null && actual.SequenceEqual(expected);
    }

    private static string Fmt(long[]? values)
    {
        return values == null ? "null" : "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // occupancy: 3 on [1,3), 5 on [3,5), 4 on [5,8), 0 after 8
        List<BusiestPeriod.Entry> entries = new List<BusiestPeriod.Entry> { Enter(1, 3), Enter(3, 2), Leave(5, 1), Leave(8, 4) };
        long[]? result = BusiestPeriod.Compute(entries);
        Check(1, SameArray(result, new long[] { 3, 5 }),
            "single peak | Expected: (3, 5), Got: " + Fmt(result));

        List<BusiestPeriod.Entry> shuffled = new List<BusiestPeriod.Entry> { Leave(8, 4), Enter(3, 2), Enter(1, 3), Leave(5, 1) };
        List<BusiestPeriod.Entry> snapshot = new List<BusiestPeriod.Entry>(shuffled);
        result = BusiestPeriod.Compute(shuffled);
        Check(2, SameArray(result, new long[] { 3, 5 }) && shuffled.SequenceEqual(snapshot),
            "unsorted input, input unchanged | Got: " + Fmt(result));

        // Two equal peaks -> the earliest is returned.
        entries = new List<BusiestPeriod.Entry> { Enter(1, 2), Leave(3, 2), Enter(5, 2), Leave(7, 2) };
        result = BusiestPeriod.Compute(entries);
        Check(3, SameArray(result, new long[] { 1, 3 }),
            "tie goes to the earliest period | Expected: (1, 3), Got: " + Fmt(result));

        // At t=4 two leave while three arrive: net +1, so occupancy is 3 on [4, 9). A naive "enters first" sweep
        // would see a phantom peak of 5.
        entries = new List<BusiestPeriod.Entry> { Enter(1, 2), Enter(4, 3), Leave(4, 2), Leave(9, 3) };
        result = BusiestPeriod.Compute(entries);
        Check(4, SameArray(result, new long[] { 4, 9 }),
            "simultaneous enter/exit uses the net change | Expected: (4, 9), Got: " + Fmt(result));

        Check(5, BusiestPeriod.Compute(new List<BusiestPeriod.Entry>()) == null, "no entries | Expected: null");

        result = BusiestPeriod.Compute(new List<BusiestPeriod.Entry> { Enter(10, 4), Leave(20, 4) });
        Check(6, SameArray(result, new long[] { 10, 20 }),
            "a single visit | Expected: (10, 20), Got: " + Fmt(result));

        // Realistic Unix timestamps.
        entries = new List<BusiestPeriod.Entry> { Enter(1526579928L, 3), Enter(1526580000L, 1), Leave(1526580382L, 2), Leave(1526580500L, 2) };
        result = BusiestPeriod.Compute(entries);
        Check(7, SameArray(result, new long[] { 1526580000L, 1526580382L }),
            "Unix timestamps | Got: " + Fmt(result));

        return failures > 0 ? 1 : 0;
    }
}
