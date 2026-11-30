/*
 * This problem was asked by Postmates.
 *
 * The "active time" of a courier is the time between the pickup and dropoff of a delivery. Given a set of data formatted like the following:
 *
 * (delivery id, timestamp, pickup/dropoff)
 * Calculate the total active time in seconds. A courier can pick up multiple orders before dropping them off. The timestamp is in unix epoch seconds.
 *
 * For example, if the input is the following:
 *
 * (1, 1573280047, 'pickup')
 * (1, 1570320725, 'dropoff')
 * (2, 1570321092, 'pickup')
 * (3, 1570321212, 'pickup')
 * (3, 1570322352, 'dropoff')
 * (2, 1570323012, 'dropoff')
 * The total active time would be 1260 seconds.
 *
 * (In C# each tuple is an Event record: DeliveryId, Timestamp, Kind with Kind "pickup" or "dropoff".)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_intervals_CourierActiveTime;

public static class CourierActiveTime
{
    /// <summary>One event: a delivery id (any type with sensible Equals/GetHashCode), a unix timestamp and "pickup"/"dropoff".</summary>
    public record Event<T>(T DeliveryId, long Timestamp, string Kind);

    /// <summary>
    /// The courier is "active" at any moment when at least one picked-up order has not yet been dropped off;
    /// overlapping deliveries are counted once (picking up three orders and dropping them all at once is one
    /// stretch of time, not three). Sweep the events in time order, keeping the number of orders on board, and add
    /// up the time spent with that number above zero. Equal timestamps are processed pickups first, so back-to-back
    /// orders (a dropoff at the instant of the next pickup) do not matter either way.
    ///
    /// Events may come in any order. ArgumentException (Python: ValueError) for an unknown kind, a
    /// delivery picked up twice, a dropoff without a pickup, a dropoff earlier than its pickup, or a delivery never
    /// dropped off.
    ///
    /// Erratum: the prompt's example cannot be reproduced. Delivery 1 is dropped off (1570320725) long before
    /// its listed pickup (1573280047), which is invalid input and throws ArgumentException here, and the
    /// remaining deliveries 2 and 3 overlap for 1920 seconds in total (1570321092 to 1570323012), not 1260. The
    /// documented behaviour is the one above.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static long TotalActiveTime<T>(List<Event<T>> events) where T : notnull
    {
        Dictionary<T, long> pickups = new Dictionary<T, long>();
        HashSet<T> dropped = new HashSet<T>();
        // Stable sort by (timestamp, not-a-pickup): pickups first at equal timestamps.
        List<Event<T>> ordered = events.OrderBy(e => e.Timestamp).ThenBy(e => e.Kind != "pickup").ToList();
        foreach (Event<T> e in ordered)
        {
            if (e.Kind == "pickup")
            {
                if (pickups.ContainsKey(e.DeliveryId))
                {
                    throw new ArgumentException("delivery " + e.DeliveryId + " picked up twice");
                }
                pickups[e.DeliveryId] = e.Timestamp;
            }
            else if (e.Kind == "dropoff")
            {
                if (!pickups.ContainsKey(e.DeliveryId))
                {
                    throw new ArgumentException(
                        "delivery " + e.DeliveryId + " dropped off before it was picked up");
                }
                if (dropped.Contains(e.DeliveryId))
                {
                    throw new ArgumentException("delivery " + e.DeliveryId + " dropped off twice");
                }
                dropped.Add(e.DeliveryId);
            }
            else
            {
                throw new ArgumentException("unknown event kind '" + e.Kind + "'");
            }
        }
        if (dropped.Count != pickups.Count)
        {
            SortedSet<string> missing = new SortedSet<string>(StringComparer.Ordinal);
            foreach (T id in pickups.Keys)
            {
                if (!dropped.Contains(id))
                {
                    missing.Add(id.ToString() ?? "null");
                }
            }
            throw new ArgumentException("deliveries never dropped off: [" + string.Join(", ", missing) + "]");
        }

        long total = 0;
        int onBoard = 0;
        long since = 0;
        foreach (Event<T> e in ordered)
        {
            if (e.Kind == "pickup")
            {
                if (onBoard == 0)
                {
                    since = e.Timestamp;
                }
                onBoard++;
            }
            else
            {
                onBoard--;
                if (onBoard == 0)
                {
                    total = checked(total + checked(e.Timestamp - since));
                }
            }
        }
        return total;
    }

    /// <summary>Independent oracle: build each delivery's [pickup, dropoff] interval and merge the intervals.</summary>
    public static long TotalActiveTimeByMerging<T>(List<Event<T>> events) where T : notnull
    {
        Dictionary<T, long> starts = new Dictionary<T, long>();
        Dictionary<T, long> ends = new Dictionary<T, long>();
        foreach (Event<T> e in events)
        {
            if (e.Kind == "pickup")
            {
                starts[e.DeliveryId] = e.Timestamp;
            }
            else
            {
                ends[e.DeliveryId] = e.Timestamp;
            }
        }
        List<long[]> intervals = new List<long[]>();
        foreach (T delivery in starts.Keys)
        {
            intervals.Add(new long[] { starts[delivery], ends[delivery] });
        }
        intervals = intervals.OrderBy(iv => iv[0]).ThenBy(iv => iv[1]).ToList();
        long total = 0;
        bool haveEnd = false;
        long currentEnd = 0;
        foreach (long[] iv in intervals)
        {
            if (!haveEnd || iv[0] > currentEnd)
            {
                total += iv[1] - iv[0];
                currentEnd = iv[1];
                haveEnd = true;
            }
            else if (iv[1] > currentEnd)
            {
                total += iv[1] - currentEnd;
                currentEnd = iv[1];
            }
        }
        return total;
    }
}

/// <summary>Exact port of java.util.Random's 48-bit LCG.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return unchecked((int)(seed >>> (48 - bits)));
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
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }

    /// <summary>Same algorithm as Collections.shuffle(list, rnd) for a random-access list.</summary>
    public void Shuffle<T>(List<T> list)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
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

    private static CourierActiveTime.Event<object> Ev(object id, long ts, string kind)
    {
        return new CourierActiveTime.Event<object>(id, ts, kind);
    }

    private static List<CourierActiveTime.Event<object>> Events(params CourierActiveTime.Event<object>[] items)
    {
        List<CourierActiveTime.Event<object>> list = new List<CourierActiveTime.Event<object>>();
        foreach (CourierActiveTime.Event<object> item in items)
        {
            list.Add(item);
        }
        return list;
    }

    // Java record toString format, for failure messages
    private static string ShowEvent(CourierActiveTime.Event<object> e)
    {
        return "Event[deliveryId=" + e.DeliveryId + ", timestamp=" + e.Timestamp + ", kind=" + e.Kind + "]";
    }

    private static string ShowEvents(List<CourierActiveTime.Event<object>> events)
    {
        return "[" + string.Join(", ", events.Select(ShowEvent)) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<CourierActiveTime.Event<object>> prompt = Events(Ev(1, 1573280047L, "pickup"), Ev(1, 1570320725L, "dropoff"),
            Ev(2, 1570321092L, "pickup"), Ev(3, 1570321212L, "pickup"), Ev(3, 1570322352L, "dropoff"),
            Ev(2, 1570323012L, "dropoff"));
        bool ok = false;
        try
        {
            CourierActiveTime.TotalActiveTime(prompt);
            ok = false;
        }
        catch (ArgumentException)
        {
            ok = true;
        }
        Check(1, ok, "the prompt's data as printed is invalid (delivery 1 is dropped off before it is picked up): "
            + "ArgumentException");

        List<CourierActiveTime.Event<object>> rest = prompt.GetRange(2, prompt.Count - 2);
        long result = CourierActiveTime.TotalActiveTime(rest);
        Check(2, result == 1920 && result == CourierActiveTime.TotalActiveTimeByMerging(rest),
            "deliveries 2 and 3 from the prompt: 3 sits inside 2, so the active time is 1570323012 - 1570321092 "
                + "= 1920 (not 1260) | Got: " + result);

        List<CourierActiveTime.Event<object>> fixedEvents = new List<CourierActiveTime.Event<object>>();
        fixedEvents.Add(Ev(1, 1570320047L, "pickup"));
        fixedEvents.AddRange(prompt.GetRange(1, prompt.Count - 1));
        result = CourierActiveTime.TotalActiveTime(fixedEvents);
        Check(3, result == 678 + 1920 && result == CourierActiveTime.TotalActiveTimeByMerging(fixedEvents),
            "with delivery 1 given a pickup before its dropoff (678 s), the total is 678 + 1920 | Got: " + result);

        List<List<CourierActiveTime.Event<object>>> caseEvents = new List<List<CourierActiveTime.Event<object>>>
        {
            Events(),
            Events(Ev(1, 10, "pickup"), Ev(1, 25, "dropoff")),
            // a gap in between is idle
            Events(Ev(1, 10, "pickup"), Ev(1, 20, "dropoff"), Ev(2, 30, "pickup"), Ev(2, 35, "dropoff")),
            // partial overlap
            Events(Ev(1, 10, "pickup"), Ev(2, 15, "pickup"), Ev(1, 20, "dropoff"), Ev(2, 30, "dropoff")),
            // same, shuffled
            Events(Ev(2, 30, "dropoff"), Ev(1, 20, "dropoff"), Ev(2, 15, "pickup"), Ev(1, 10, "pickup")),
            // back to back
            Events(Ev(1, 10, "pickup"), Ev(1, 20, "dropoff"), Ev(2, 20, "pickup"), Ev(2, 30, "dropoff")),
            // instantaneous
            Events(Ev(1, 5, "pickup"), Ev(1, 5, "dropoff")),
            Events(Ev("a", 0, "pickup"), Ev("b", 1, "pickup"), Ev("c", 2, "pickup"), Ev("c", 3, "dropoff"),
                Ev("b", 4, "dropoff"), Ev("a", 10, "dropoff")),
        };
        long[] expecteds = new long[] { 0, 15, 15, 20, 20, 20, 0, 10 };
        int testNumber = 3;
        for (int i = 0; i < caseEvents.Count; i++)
        {
            testNumber++;
            List<CourierActiveTime.Event<object>> evs = caseEvents[i];
            result = CourierActiveTime.TotalActiveTime(evs);
            Check(testNumber, result == expecteds[i] && result == CourierActiveTime.TotalActiveTimeByMerging(evs),
                evs.Count + " events | Expected: " + expecteds[i] + ", Got: " + result);
        }

        List<List<CourierActiveTime.Event<object>>> invalid = new List<List<CourierActiveTime.Event<object>>>
        {
            Events(Ev(1, 10, "pickup")),
            Events(Ev(1, 10, "dropoff")),
            Events(Ev(1, 10, "pickup"), Ev(1, 12, "pickup"), Ev(1, 20, "dropoff")),
            Events(Ev(1, 10, "pickup"), Ev(1, 20, "dropoff"), Ev(1, 30, "dropoff")),
            Events(Ev(1, 10, "pickup"), Ev(1, 20, "teleport")),
            Events(Ev(1, 20, "pickup"), Ev(1, 10, "dropoff")),
        };
        testNumber++;
        List<List<CourierActiveTime.Event<object>>> accepted = new List<List<CourierActiveTime.Event<object>>>();
        foreach (List<CourierActiveTime.Event<object>> invalidCase in invalid)
        {
            try
            {
                CourierActiveTime.TotalActiveTime(invalidCase);
                accepted.Add(invalidCase);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(testNumber, accepted.Count == 0,
            "unmatched, repeated, unknown or out-of-order events throw ArgumentException | Accepted: "
                + "[" + string.Join(", ", accepted.Select(ShowEvents)) + "]");

        testNumber++;
        JavaRandom rng = new JavaRandom(179);
        List<List<CourierActiveTime.Event<object>>> bad = new List<List<CourierActiveTime.Event<object>>>();
        for (int round = 0; round < 1000; round++)
        {
            List<CourierActiveTime.Event<object>> roundEvents = new List<CourierActiveTime.Event<object>>();
            int deliveries = rng.NextInt(9);
            for (int delivery = 0; delivery < deliveries; delivery++)
            {
                int start = rng.NextInt(101);
                roundEvents.Add(Ev(delivery, start, "pickup"));
                roundEvents.Add(Ev(delivery, start + rng.NextInt(41), "dropoff"));
            }
            rng.Shuffle(roundEvents);
            if (CourierActiveTime.TotalActiveTime(roundEvents) != CourierActiveTime.TotalActiveTimeByMerging(roundEvents))
            {
                bad.Add(roundEvents);
            }
        }
        string badText = bad.Count == 0 ? "[]" : ShowEvents(bad[0]);
        Check(testNumber, bad.Count == 0,
            "1000 seeded random shuffled courier days equal the merged-intervals total | Bad: "
                + badText);

        return failures > 0 ? 1 : 0;
    }
}
