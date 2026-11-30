/*
 * This problem was asked by Google.
 *
 * Implement a key value store, where keys and values are integers, with the following methods:
 *
 * update(key, vl): updates the value at key to val, or sets it if doesn't exist
 * get(key): returns the value with key, or null if no such value exists
 * maxKey(val): returns the largest key with value val, or null if no key with that value exists
 * For example, if we ran the following calls:
 *
 * kv.update(1, 1)
 * kv.update(2, 1)
 * And then called kv.maxKey(1), it should return 2, since it's the largest key with value 1
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_data_structures_IntegerKeyValueStore;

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
}

/// <summary>
/// A hash map key -> value answers get in O(1). For maxKey we also keep, for every value, a max-heap of the keys
/// that have been given that value (a PriorityQueue with a reverse-order comparator; keys are not negated, so
/// long.MinValue is safe).
///
/// update(key, v) writes the map and, if the value changed, pushes the key onto v's heap. It does NOT remove
/// the key from its old value's heap (that would be O(n)); instead stale entries are discarded lazily: when
/// maxKey(v) looks at the top of v's heap, it pops entries whose key no longer holds value v (or that are
/// duplicates of an already seen state) until the top is genuine. Each pushed entry is popped at most once, so the
/// cost is amortised O(log n) per operation.
///
/// Keys and values are longs (a superset of the int range); get and maxKey return null for "no such value".
///
/// Time Complexity: get O(1); update and maxKey O(log n) amortised
/// Space Complexity: O(number of updates) because stale entries wait to be purged
/// </summary>
public class IntegerKeyValueStore
{
    private readonly Dictionary<long, long> values = new Dictionary<long, long>();
    private readonly Dictionary<long, PriorityQueue<long, long>> keysByValue = new Dictionary<long, PriorityQueue<long, long>>();

    /// <summary>Updates the value at key to val, or sets it if it does not exist.</summary>
    public void Update(long key, long val)
    {
        if (values.TryGetValue(key, out long current) && current == val)
        {
            return;
        }
        values[key] = val;
        if (!keysByValue.TryGetValue(val, out PriorityQueue<long, long>? heap))
        {
            heap = new PriorityQueue<long, long>(Comparer<long>.Create((a, b) => b.CompareTo(a)));
            keysByValue[val] = heap;
        }
        heap.Enqueue(key, key);
    }

    /// <summary>Returns the value stored at key, or null if no such key exists (a stored 0 is a real value).</summary>
    public long? Get(long key)
    {
        if (values.TryGetValue(key, out long found))
        {
            return found;
        }
        return null;
    }

    /// <summary>Returns the largest key with value val, or null if no key holds that value.</summary>
    public long? MaxKey(long val)
    {
        if (!keysByValue.TryGetValue(val, out PriorityQueue<long, long>? heap))
        {
            return null;
        }
        while (heap.Count > 0 && !HoldsValue(heap.Peek(), val))
        {
            heap.Dequeue();
        }
        if (heap.Count == 0)
        {
            keysByValue.Remove(val);
            return null;
        }
        return heap.Peek();
    }

    private bool HoldsValue(long key, long val)
    {
        return values.TryGetValue(key, out long held) && held == val;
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

    private static bool IsVal(long? actual, long expected)
    {
        return actual.HasValue && actual.Value == expected;
    }

    private static string Str(long? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        IntegerKeyValueStore kv = new IntegerKeyValueStore();
        kv.Update(1, 1);
        kv.Update(2, 1);
        Check(1, IsVal(kv.MaxKey(1), 2), "prompt example: keys 1 and 2 hold 1, so maxKey(1) is 2 | Got: " + Str(kv.MaxKey(1)));

        Check(2, IsVal(kv.Get(1), 1) && IsVal(kv.Get(2), 1) && kv.Get(3) == null,
                "get returns the value, or null for a missing key");

        Check(3, kv.MaxKey(99) == null && new IntegerKeyValueStore().MaxKey(0) == null,
                "maxKey of a value nobody holds is null");

        kv.Update(2, 5);
        Check(4, IsVal(kv.MaxKey(1), 1) && IsVal(kv.MaxKey(5), 2) && IsVal(kv.Get(2), 5),
                "updating a key moves it to its new value (maxKey(1) falls back to 1) | Got: " + Str(kv.MaxKey(1)) + ", "
                        + Str(kv.MaxKey(5)));

        kv.Update(2, 1);
        kv.Update(2, 1);
        Check(5, IsVal(kv.MaxKey(1), 2) && kv.MaxKey(5) == null,
                "a key moving back to a value is found again, and repeating an update changes nothing");

        kv.Update(-4, 1);
        kv.Update(0, 1);
        Check(6, IsVal(kv.MaxKey(1), 2) && IsVal(kv.Get(-4), 1), "negative keys and zero are fine; the largest key still wins");

        kv = new IntegerKeyValueStore();
        kv.Update(7, 0);
        Check(7, IsVal(kv.Get(7), 0) && IsVal(kv.MaxKey(0), 7) && kv.Get(8) == null,
                "a stored value of 0 is a real value, not 'missing'");

        int testNumber = 7;
        long[][] configs = { new long[] { 173, 6, 3 }, new long[] { 174, 40, 5 }, new long[] { 175, 500, 20 } };
        foreach (long[] config in configs)
        {
            int seed = (int)config[0];
            int keyRange = (int)config[1];
            int valueRange = (int)config[2];
            testNumber++;
            JavaRandom rng = new JavaRandom(seed);
            IntegerKeyValueStore subject = new IntegerKeyValueStore();
            Dictionary<long, long> oracle = new Dictionary<long, long>();
            string? bad = null;
            for (int step = 0; step < 5000; step++)
            {
                long key = rng.NextInt(2 * keyRange + 1) - keyRange;
                long val = rng.NextInt(valueRange + 1);
                subject.Update(key, val);
                oracle[key] = val;
                long query = rng.NextInt(valueRange + 2);
                long? expected = null;
                foreach (KeyValuePair<long, long> entry in oracle)
                {
                    if (entry.Value == query && (!expected.HasValue || entry.Key > expected.Value))
                    {
                        expected = entry.Key;
                    }
                }
                long? got = subject.MaxKey(query);
                if (got != expected || !IsVal(subject.Get(key), val)
                        || subject.Get(1_000_000_000L) != null)
                {
                    bad = "mismatch at step " + step;
                    break;
                }
            }
            string badText = bad ?? "";
            int keyCount = 2 * keyRange + 1;
            int valueCount = valueRange + 1;
            Check(testNumber, bad == null, $"5000 seeded random updates and queries ({keyCount} keys, "
                    + $"{valueCount} values) match a plain map scan | {badText}");
        }

        testNumber++;
        kv = new IntegerKeyValueStore();
        int n = 100_000;
        for (int k = 0; k < n; k++)
        {
            kv.Update(k, 1);
        }
        for (int k = 0; k < n; k++)
        {
            kv.Update(k, 2);
        }
        Check(testNumber, kv.MaxKey(1) == null && IsVal(kv.MaxKey(2), n - 1),
                n + " keys moved from value 1 to 2: stale entries are purged lazily and the answers stay right");

        // Extra Java case: extreme long keys and values (no negation trick, so long.MinValue works).
        testNumber++;
        kv = new IntegerKeyValueStore();
        kv.Update(long.MinValue, long.MaxValue);
        kv.Update(long.MaxValue, long.MaxValue);
        kv.Update(0, long.MinValue);
        bool ok = IsVal(kv.MaxKey(long.MaxValue), long.MaxValue) && IsVal(kv.MaxKey(long.MinValue), 0);
        kv.Update(long.MaxValue, 0);
        ok &= IsVal(kv.MaxKey(long.MaxValue), long.MinValue) && IsVal(kv.MaxKey(0), long.MaxValue);
        Check(testNumber, ok, "extreme keys and values (long.MinValue / long.MaxValue) are handled");

        return failures > 0 ? 1 : 0;
    }
}
