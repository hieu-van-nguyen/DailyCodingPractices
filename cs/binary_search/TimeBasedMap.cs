/*
 * This problem was asked by Stripe.
 *
 * Write a map implementation with a get function that lets you retrieve
 * the value of a key at a particular time.
 *
 * It should contain the following methods:
 *
 * set(key, value, time): sets key to value for t = time.
 * get(key, time): gets the key at t = time.
 * The map should work like this. If we set a key at a particular time, it
 * will maintain that value forever or until it gets set at a later time.
 * In other words, when we get a key at a time, it should return the value
 * that was set for that key set at the most recent time.
 *
 * Consider the following examples:
 *
 * d.set(1, 1, 0) # set key 1 to value 1 at time 0
 * d.set(1, 2, 2) # set key 1 to value 2 at time 2
 * d.get(1, 1) # get key 1 at time 1 should be 1
 * d.get(1, 3) # get key 1 at time 3 should be 2
 * d.set(1, 1, 5) # set key 1 to value 1 at time 5
 * d.get(1, 0) # get key 1 at time 0 should be null
 * d.get(1, 10) # get key 1 at time 10 should be 1
 * d.set(1, 1, 0) # set key 1 to value 1 at time 0
 * d.set(1, 2, 0) # set key 1 to value 2 at time 0
 * d.get(1, 0) # get key 1 at time 0 should be 2
 *
 * Erratum: under the rule stated above ("the value set at the most recent
 * time <= the query time"), the prompt's own 6th line is inconsistent with
 * the rest of its trace -- `d.get(1, 0)` after `d.set(1, 1, 0)` should
 * return 1 (a value *was* set for time 0), not null, by the very rule the
 * prompt just defined. Every other line in the prompt's trace (including
 * the last three, which require last-write-wins between two sets made at
 * the *same* timestamp) is consistent with the standard rule, so that's
 * what's implemented and tested here; the one contradictory line is
 * treated as a prompt typo rather than a spec to satisfy.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_binary_search_TimeBasedMap;

public class TimeBasedMap<K, V> where K : notnull
{
    /** The two parallel lists kept for one key. */
    private sealed class History<TValue>
    {
        public readonly List<long> Times = new List<long>();
        public readonly List<TValue> Values = new List<TValue>();
    }

    private readonly Dictionary<K, History<V>> histories = new Dictionary<K, History<V>>();

    /**
     * Each key maps to two parallel lists: times (non-decreasing, since Set() calls are appended in time
     * order) and values. Get() binary searches times for the rightmost entry <= the query time --
     * an upper-bound search (not a lower-bound one) is what makes two Set() calls at the SAME timestamp
     * resolve to the later (last-written) one, since the later append sits to the right of the earlier one in
     * equal-time runs.
     *
     * Time Complexity: O(log k) per get (k = number of Set() calls for that key), O(1) amortized per set
     * Space Complexity: O(k) per key
     *
     * Note: Java's Get returns null for "no value"; to keep that behavior in C# for value types, instantiate
     * with a nullable value type argument (e.g. TimeBasedMap of int and int?).
     */
    public TimeBasedMap()
    {
    }

    /** Sets key to value for t = time. */
    public void Set(K key, V value, long time)
    {
        if (!histories.TryGetValue(key, out History<V>? history))
        {
            history = new History<V>();
            histories[key] = history;
        }
        history.Times.Add(time);
        history.Values.Add(value);
    }

    /**
     * Returns the value set for the key at the most recent time <= the given time (the last write wins among
     * equal times), or null if the key is unknown or the time precedes its earliest Set().
     */
    public V? Get(K key, long time)
    {
        if (!histories.TryGetValue(key, out History<V>? history))
        {
            return default;
        }

        // Upper bound: first index whose time is > the query time.
        int lo = 0;
        int hi = history.Times.Count;
        while (lo < hi)
        {
            int mid = lo + (hi - lo) / 2;
            if (history.Times[mid] <= time)
            {
                lo = mid + 1;
            }
            else
            {
                hi = mid;
            }
        }
        int index = lo - 1;
        if (index < 0)
        {
            return default;
        }

        return history.Values[index];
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

    private static string Str(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        var d = new TimeBasedMap<int, int?>();
        d.Set(1, 1, 0);
        d.Set(1, 2, 2);

        int? result1 = d.Get(1, 1);
        Check(1, result1 == 1, "get(1, 1) | Expected: 1, Got: " + Str(result1));

        int? result2 = d.Get(1, 3);
        Check(2, result2 == 2, "get(1, 3) | Expected: 2, Got: " + Str(result2));

        d.Set(1, 1, 5);
        int? result3 = d.Get(1, 10);
        Check(3, result3 == 1, "get(1, 10) | Expected: 1, Got: " + Str(result3));

        // Querying before the earliest Set() for a key returns null.
        var d2 = new TimeBasedMap<int, int?>();
        d2.Set(1, 100, 5);
        int? result4 = d2.Get(1, 2);
        Check(4, result4 == null, "get before earliest set | Expected: null, Got: " + Str(result4));

        // Last-write-wins at an identical timestamp: this is the discriminating case -- an upper-bound search
        // gives 2 (the later set), while a lower-bound search would incorrectly give 1 (the earlier set).
        var d3 = new TimeBasedMap<int, int?>();
        d3.Set(1, 1, 0);
        d3.Set(1, 2, 0);
        int? result5 = d3.Get(1, 0);
        Check(5, result5 == 2, "Last-write-wins at same timestamp | Expected: 2, Got: " + Str(result5));

        // Unknown key.
        int? result6 = d.Get(999, 0);
        Check(6, result6 == null, "get(unknown key) | Expected: null, Got: " + Str(result6));

        return failures > 0 ? 1 : 0;
    }
}
