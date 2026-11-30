/*
 * This problem was asked by Dropbox.
 *
 * Create a data structure that performs all the following operations in O(1)
 * time:
 *
 * plus: Add a key with value 1. If the key already exists, increment its value
 * by one.
 * minus: Decrement the value of a key. If the key's value is currently 1, remove
 * it.
 * getMax: Return a key with the highest value.
 * getMin: Return a key with the lowest value.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_data_structures_AllOneCounter;

/// <summary>Stand-in for java.util.NoSuchElementException.</summary>
public class NoSuchElementException : InvalidOperationException
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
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
            for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
            {
            }
        }
        return r;
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }

    public bool NextBoolean()
    {
        return Next(1) != 0;
    }
}

/// <summary>
/// A hash map from key to its entry, plus a doubly linked list of buckets kept in strictly increasing order of
/// count. Each bucket owns a circular doubly linked list of the keys that currently have that count. The lowest
/// bucket holds the minimum keys and the highest bucket the maximum ones, so GetMin and GetMax just read the end
/// buckets.
///
/// plus: the key moves from its bucket (count c) to the neighbouring bucket with count c + 1, which is created
/// right after it if it does not exist. minus: symmetric, to c - 1 (a key at 1 is deleted). Empty buckets are
/// unlinked immediately, so the list never contains one. Every step is a constant number of pointer changes: no
/// sets or maps are iterated, so the O(1) bound is genuine, not just amortised (hash map operations are expected
/// O(1)).
///
/// A missing key reads as 0; minus on a missing key throws NoSuchElementException; GetMax and GetMin
/// return default (null for reference types) when the structure is empty, and TryGetMax/TryGetMin report
/// emptiness explicitly (needed for value-type keys, where default is a valid key).
///
/// Time Complexity: O(1) per operation
/// Space Complexity: O(k) for k distinct keys
/// </summary>
public class AllOneCounter<K> where K : notnull
{
    private sealed class Entry
    {
        public readonly K Key;
        public Bucket? Owner;
        public Entry? Prev;
        public Entry? Next;

        public Entry(K key)
        {
            Key = key;
        }
    }

    private sealed class Bucket
    {
        public readonly int Count;
        public Entry? Head;                  // one entry of a circular list of the keys with this count
        public Bucket? Prev;
        public Bucket? Next;

        public Bucket(int count)
        {
            Count = count;
        }
    }

    private readonly Dictionary<K, Entry> entries = new Dictionary<K, Entry>();
    private readonly Bucket low = new Bucket(0);      // sentinels; real counts start at 1
    private readonly Bucket high = new Bucket(0);

    public AllOneCounter()
    {
        low.Next = high;
        high.Prev = low;
    }

    // --- linked-list plumbing ---

    private Bucket InsertBucketAfter(Bucket bucket, int count)
    {
        Bucket created = new Bucket(count);
        created.Prev = bucket;
        created.Next = bucket.Next;
        bucket.Next!.Prev = created;
        bucket.Next = created;
        return created;
    }

    private void Attach(Entry entry, Bucket bucket)
    {
        entry.Owner = bucket;
        if (bucket.Head == null)
        {
            entry.Prev = entry;
            entry.Next = entry;
            bucket.Head = entry;
        }
        else
        {
            Entry tail = bucket.Head.Prev!;
            entry.Next = bucket.Head;
            entry.Prev = tail;
            tail.Next = entry;
            bucket.Head.Prev = entry;
        }
    }

    private void Detach(Entry entry)
    {
        Bucket bucket = entry.Owner!;
        if (ReferenceEquals(entry.Next, entry))                      // the only key: the bucket disappears
        {
            bucket.Head = null;
            bucket.Prev!.Next = bucket.Next;
            bucket.Next!.Prev = bucket.Prev;
        }
        else
        {
            entry.Prev!.Next = entry.Next;
            entry.Next!.Prev = entry.Prev;
            if (ReferenceEquals(bucket.Head, entry))
            {
                bucket.Head = entry.Next;
            }
        }
        entry.Owner = null;
        entry.Prev = null;
        entry.Next = null;
    }

    // --- public operations ---

    /// <summary>Adds the key with value 1, or increments its value by one if it already exists.</summary>
    public void Plus(K key)
    {
        if (!entries.TryGetValue(key, out Entry? existing))
        {
            Entry created = new Entry(key);
            entries[key] = created;
            Bucket first = low.Next!;
            if (first.Count != 1)                    // also true when that is the high sentinel (count 0)
            {
                first = InsertBucketAfter(low, 1);
            }
            Attach(created, first);
            return;
        }
        Bucket old = existing.Owner!;
        Bucket target = old.Next!;
        if (target.Count != old.Count + 1)            // the high sentinel has count 0, so it never matches
        {
            target = InsertBucketAfter(old, old.Count + 1);
        }
        Detach(existing);
        Attach(existing, target);
    }

    /// <summary>Decrements the value of the key, removing it if its value is currently 1. Throws if the key is absent.</summary>
    public void Minus(K key)
    {
        if (!entries.TryGetValue(key, out Entry? entry))
        {
            throw new NoSuchElementException(key.ToString() ?? "null");
        }
        Bucket old = entry.Owner!;
        if (old.Count == 1)
        {
            Detach(entry);
            entries.Remove(key);
            return;
        }
        Bucket target = old.Prev!;
        if (target.Count != old.Count - 1)            // the low sentinel has count 0, never equal to count - 1 >= 1
        {
            target = InsertBucketAfter(old.Prev!, old.Count - 1);
        }
        Detach(entry);
        Attach(entry, target);
    }

    /// <summary>A key with the highest value; false (and default key) if the structure is empty.</summary>
    public bool TryGetMax(out K key)
    {
        Bucket bucket = high.Prev!;
        if (ReferenceEquals(bucket, low))
        {
            key = default!;
            return false;
        }
        key = bucket.Head!.Key;
        return true;
    }

    /// <summary>A key with the lowest value; false (and default key) if the structure is empty.</summary>
    public bool TryGetMin(out K key)
    {
        Bucket bucket = low.Next!;
        if (ReferenceEquals(bucket, high))
        {
            key = default!;
            return false;
        }
        key = bucket.Head!.Key;
        return true;
    }

    /// <summary>A key with the highest value, or default (null for reference types) if the structure is empty.</summary>
    public K? GetMax()
    {
        return TryGetMax(out K key) ? key : default;
    }

    /// <summary>A key with the lowest value, or default (null for reference types) if the structure is empty.</summary>
    public K? GetMin()
    {
        return TryGetMin(out K key) ? key : default;
    }

    /// <summary>The key's value; a missing key reads as 0.</summary>
    public int Count(K key)
    {
        return entries.TryGetValue(key, out Entry? entry) ? entry.Owner!.Count : 0;
    }

    /// <summary>Number of distinct keys.</summary>
    public int Size()
    {
        return entries.Count;
    }

    /// <summary>For tests: true if no bucket exists (walks nothing, just looks at the sentinels).</summary>
    public bool HasNoBuckets()
    {
        return ReferenceEquals(low.Next, high);
    }

    /// <summary>For tests: bucket counts strictly increase, no bucket is empty, every key sits in the right bucket.</summary>
    public bool CheckInvariants()
    {
        int seen = 0;
        int previous = 0;
        Bucket bucket = low.Next!;
        while (!ReferenceEquals(bucket, high))
        {
            if (bucket.Count <= previous || bucket.Head == null || !ReferenceEquals(bucket.Next!.Prev, bucket))
            {
                return false;
            }
            Entry entry = bucket.Head;
            while (true)
            {
                if (!ReferenceEquals(entry.Owner, bucket)
                        || !entries.TryGetValue(entry.Key, out Entry? found)
                        || !ReferenceEquals(found, entry))
                {
                    return false;
                }
                seen++;
                entry = entry.Next!;
                if (ReferenceEquals(entry, bucket.Head))
                {
                    break;
                }
            }
            previous = bucket.Count;
            bucket = bucket.Next!;
        }
        return seen == entries.Count;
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

    private static bool IsOneOf(string? value, string a, string b)
    {
        return value != null && (value == a || value == b);
    }

    private static int Lookup(Dictionary<int, int> map, int key)
    {
        return map.TryGetValue(key, out int found) ? found : -1;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        AllOneCounter<string> counter = new AllOneCounter<string>();
        bool ok = counter.GetMax() == null && counter.GetMin() == null && counter.Size() == 0;
        Check(1, ok, "an empty structure has no max or min");

        counter.Plus("a");
        ok = counter.GetMax() == "a" && counter.GetMin() == "a" && counter.Count("a") == 1;
        Check(2, ok, "one key: it is both the max and the min with value 1");

        foreach (string letter in new string[] { "a", "a", "b" })
        {
            counter.Plus(letter);                              // a=3, b=1
        }
        ok = counter.GetMax() == "a" && counter.GetMin() == "b" && counter.Count("a") == 3;
        Check(3, ok, "a=3, b=1: max a, min b");

        counter.Minus("a");
        counter.Minus("a");                                 // a=1, b=1
        ok = IsOneOf(counter.GetMax(), "a", "b") && IsOneOf(counter.GetMin(), "a", "b") && counter.Count("a") == 1;
        Check(4, ok, "both at 1: any key may be returned, and both are");

        counter.Minus("a");                                 // a removed
        ok = counter.GetMax() == "b" && counter.GetMin() == "b" && counter.Count("a") == 0
                && counter.Size() == 1;
        Check(5, ok, "minus at value 1 removes the key (reads as 0 afterwards)");

        try
        {
            counter.Minus("zzz");
            ok = false;
        }
        catch (NoSuchElementException)
        {
            ok = true;
        }
        Check(6, ok, "minus on a missing key throws NoSuchElementException");

        counter.Minus("b");
        ok = counter.GetMax() == null && counter.Size() == 0 && counter.CheckInvariants() && counter.HasNoBuckets();
        Check(7, ok, "removing the last key leaves no buckets behind");

        int testNumber = 7;
        int[][] configs = { new int[] { 3, 4000 }, new int[] { 12, 6000 }, new int[] { 200, 6000 } };
        foreach (int[] config in configs)
        {
            int alphabetSize = config[0];
            int steps = config[1];
            testNumber++;
            JavaRandom rng = new JavaRandom(162 + alphabetSize);
            AllOneCounter<int> subject = new AllOneCounter<int>();
            Dictionary<int, int> oracle = new Dictionary<int, int>();
            string? bad = null;
            for (int step = 0; step < steps; step++)
            {
                int key = rng.NextInt(alphabetSize);
                int current = oracle.TryGetValue(key, out int currentValue) ? currentValue : 0;
                if (current > 0 && rng.NextDouble() < 0.45)
                {
                    subject.Minus(key);
                    int remaining = oracle[key] - 1;
                    if (remaining == 0)
                    {
                        oracle.Remove(key);
                    }
                    else
                    {
                        oracle[key] = remaining;
                    }
                }
                else
                {
                    subject.Plus(key);
                    oracle[key] = current + 1;
                }
                int? highest = null;
                int? lowest = null;
                foreach (int value in oracle.Values)
                {
                    highest = highest == null ? value : Math.Max(highest.Value, value);
                    lowest = lowest == null ? value : Math.Min(lowest.Value, value);
                }
                int? gotHigh = subject.TryGetMax(out int hiKey) ? hiKey : (int?)null;
                int? gotLow = subject.TryGetMin(out int loKey) ? loKey : (int?)null;
                bool mismatch = (gotHigh == null) != (highest == null)
                        || (highest != null && (Lookup(oracle, gotHigh!.Value) != highest.Value || Lookup(oracle, gotLow!.Value) != lowest!.Value))
                        || subject.Size() != oracle.Count
                        || (step % 25 == 0 && !subject.CheckInvariants());
                if (mismatch)
                {
                    bad = "mismatch at step " + step;
                    break;
                }
            }
            bool same = bad == null;
            if (same)
            {
                foreach (KeyValuePair<int, int> e in oracle)
                {
                    same &= subject.Count(e.Key) == e.Value;
                }
            }
            Check(testNumber, same, steps + " seeded random plus/minus on " + alphabetSize
                    + " keys: max and min values match a Map oracle after every step, invariants hold | "
                    + (bad == null ? "" : bad));
        }

        testNumber++;
        AllOneCounter<object> big = new AllOneCounter<object>();
        int n = 100_000;
        for (int i = 0; i < n; i++)
        {
            big.Plus(i);
        }
        for (int i = 0; i < 50; i++)
        {
            big.Plus("hot");
        }
        for (int i = 0; i < n; i++)
        {
            big.Minus(i);
        }
        ok = object.Equals("hot", big.GetMax()) && object.Equals("hot", big.GetMin()) && big.Size() == 1 && big.Count("hot") == 50
                && big.CheckInvariants();
        Check(testNumber, ok, "100000 keys added then removed (constant-time operations, no leftover buckets)");

        return failures > 0 ? 1 : 0;
    }
}
