/*
 * This problem was asked by Google.
 *
 * Implement an LFU (Least Frequently Used) cache. It should be able to be
 * initialized with a cache size n, and contain the following methods:
 *
 * set(key, value): sets key to value. If there are already n items in the
 * cache and we are adding a new item, then it should also remove the least
 * frequently used item. If there is a tie, then the least recently used
 * key should be removed.
 * get(key): gets the value at key. If no such key exists, return null.
 * Each operation should run in O(1) time.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_cache_LfuCache;

/// <summary>
/// Insertion-ordered set (Java's LinkedHashSet): O(1) add, remove and removal of the oldest element.
/// Re-adding an element that is already present does not change its position.
/// </summary>
public sealed class LinkedHashSet<T> where T : notnull
{
    private readonly LinkedList<T> order = new LinkedList<T>();
    private readonly Dictionary<T, LinkedListNode<T>> nodes = new Dictionary<T, LinkedListNode<T>>();

    public int Count
    {
        get { return nodes.Count; }
    }

    public bool IsEmpty
    {
        get { return nodes.Count == 0; }
    }

    public bool Add(T item)
    {
        if (nodes.ContainsKey(item))
        {
            return false;
        }
        nodes[item] = order.AddLast(item);
        return true;
    }

    public bool Remove(T item)
    {
        if (!nodes.TryGetValue(item, out LinkedListNode<T>? node))
        {
            return false;
        }
        order.Remove(node);
        nodes.Remove(item);
        return true;
    }

    /// <summary>Removes and returns the oldest element; throws if the set is empty.</summary>
    public T RemoveFirst()
    {
        LinkedListNode<T>? first = order.First;
        if (first == null)
        {
            throw new InvalidOperationException("set is empty");
        }
        T item = first.Value;
        order.RemoveFirst();
        nodes.Remove(item);
        return item;
    }
}

public class LfuCache<K, V> where K : notnull
{
    private readonly int capacity;
    private readonly Dictionary<K, V> values = new Dictionary<K, V>();
    private readonly Dictionary<K, int> freq = new Dictionary<K, int>();
    private readonly Dictionary<int, LinkedHashSet<K>> buckets = new Dictionary<int, LinkedHashSet<K>>();
    private int minFreq = 0;

    /// <summary>
    /// Four structures work together to keep every operation O(1):
    /// - <c>values</c>: key -&gt; value
    /// - <c>freq</c>: key -&gt; its current use count
    /// - <c>buckets</c>: freq -&gt; the keys currently at that frequency, in least-to-most-recently-used order
    ///   (insertion order of the LinkedHashSet doubles as recency order within a bucket, giving the LRU tie-break
    ///   for free)
    /// - <c>minFreq</c>: the smallest frequency that currently has any keys, so eviction never has to scan for
    ///   the minimum
    /// Bumping a key's frequency means: remove it from buckets[oldFreq] (and if that empties the bucket that
    /// happened to be minFreq, advance minFreq by 1), then insert it at the end of buckets[oldFreq + 1].
    /// Eviction just removes the front (oldest) entry of buckets[minFreq].
    ///
    /// Time Complexity: O(1) for both get and set
    /// Space Complexity: O(n)
    /// </summary>
    public LfuCache(int n)
    {
        this.capacity = n;
    }

    private LinkedHashSet<K> Bucket(int frequency)
    {
        if (!buckets.TryGetValue(frequency, out LinkedHashSet<K>? existing))
        {
            existing = new LinkedHashSet<K>();
            buckets[frequency] = existing;
        }
        return existing;
    }

    private void Bump(K key)
    {
        int oldFreq = freq[key];
        LinkedHashSet<K> old = Bucket(oldFreq);
        old.Remove(key);
        if (old.IsEmpty && minFreq == oldFreq)
        {
            minFreq++;
        }

        int newFreq = oldFreq + 1;
        freq[key] = newFreq;
        Bucket(newFreq).Add(key);
    }

    /// <summary>
    /// Returns the value for the key (counting as a use), or null if there is no such key.
    /// (Use a nullable V, e.g. <c>int?</c>, when V is a value type so that "missing" is distinguishable.)
    /// </summary>
    public V? Get(K key)
    {
        if (!values.TryGetValue(key, out V? found))
        {
            return default;
        }
        Bump(key);
        return found;
    }

    /// <summary>
    /// Sets key to value (counting as a use). If the cache is full and the key is new, first evicts the least
    /// frequently used key, breaking ties by evicting the least recently used. A capacity of zero or less stores
    /// nothing.
    /// </summary>
    public void Set(K key, V value)
    {
        if (capacity <= 0)
        {
            return;
        }

        if (values.ContainsKey(key))
        {
            values[key] = value;
            Bump(key);
            return;
        }

        if (values.Count >= capacity)
        {
            K evictKey = Bucket(minFreq).RemoveFirst();
            values.Remove(evictKey);
            freq.Remove(evictKey);
        }

        values[key] = value;
        freq[key] = 1;
        Bucket(1).Add(key);
        minFreq = 1;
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

    private static string S(string? s)
    {
        return s ?? "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        LfuCache<int, string> cache = new LfuCache<int, string>(2);
        cache.Set(1, "a");
        cache.Set(2, "b");
        string? result1 = cache.Get(1);   // freq(1) -> 2
        Check(1, "a" == result1, "get(1) | Expected: a, Got: " + S(result1));

        // 1 has freq 2, 2 has freq 1 -> 2 is LFU and should be evicted.
        cache.Set(3, "c");
        string? result2 = cache.Get(2);
        Check(2, result2 == null, "get(2) after LFU eviction | Expected: null, Got: " + S(result2));

        string? result3 = cache.Get(1);
        string? result4 = cache.Get(3);
        Check(3, "a" == result3, "get(1) survives | Expected: a, Got: " + S(result3));
        Check(4, "c" == result4, "get(3) survives | Expected: c, Got: " + S(result4));

        // Explicit frequency-tie test: a, b both at freq 1; get(a) bumps a to freq 2, leaving b as the sole
        // freq-1 (and thus LRU-among-ties) entry.
        // (V is int? so that a missing key yields null, like Java's Integer.)
        LfuCache<string, int?> tieCache = new LfuCache<string, int?>(2);
        tieCache.Set("a", 1);
        tieCache.Set("b", 2);
        tieCache.Get("a");          // freq(a)=2, freq(b)=1
        tieCache.Set("d", 4);       // evicts 'b' (b is the only freq-1 entry here)
        bool evictedB = tieCache.Get("b") == null;
        bool keptA = tieCache.Get("a") == 1;
        bool keptD = tieCache.Get("d") == 4;
        Check(5, evictedB && keptA && keptD, "Frequency-based eviction | b evicted, a and d retained");

        // Frequency-based eviction with a single min-freq bucket: a and b both land at freq 2 while bucket[1] is
        // empty, so eviction falls to whichever key is in that min-freq bucket -- this does NOT yet distinguish
        // LRU-within-a-tie from plain insertion order, since there is nothing else in bucket[2] to disambiguate
        // against.
        LfuCache<string, int?> tie2 = new LfuCache<string, int?>(2);
        tie2.Set("a", 1);
        tie2.Set("b", 2);
        tie2.Get("a");       // a: freq 2
        tie2.Get("b");       // b: freq 2 -- bucket[2] order is [a, b]
        tie2.Set("c", 3);    // cap full -> evict from minFreq=2 -> a (front of bucket[2])
        bool evictedA = tie2.Get("a") == null;
        bool keptB2 = tie2.Get("b") == 2;
        bool keptC = tie2.Get("c") == 3;
        Check(6, evictedA && keptB2 && keptC,
                "Frequency-based eviction with a single min-freq bucket | a evicted, b and c retained");

        // Real LRU-within-a-tie discriminator: three keys all reach the SAME frequency (so bucket[2] holds all
        // three, in touch order a,b,x), then the first one is re-touched -- re-ordering recency away from
        // insertion order. The next eviction must follow the new recency order (b, the now-oldest-touched of the
        // tie), not original insertion order (which would have evicted a).
        LfuCache<string, int?> tie3 = new LfuCache<string, int?>(3);
        tie3.Set("a", 1);
        tie3.Set("b", 2);
        tie3.Set("x", 3);
        tie3.Get("a");
        tie3.Get("b");
        tie3.Get("x");       // all three now at freq 2, bucket[2] order: a, b, x
        tie3.Get("a");       // a -> freq 3; bucket[2] order is now: b, x
        tie3.Set("d", 4);    // cap full -> evict from minFreq=2 -> b (LRU of the tie)
        evictedB = tie3.Get("b") == null;
        bool keptX = tie3.Get("x") == 3;
        bool keptA3 = tie3.Get("a") == 1;
        keptD = tie3.Get("d") == 4;
        Check(7, evictedB && keptX && keptA3 && keptD,
                "LRU tie-break within equal frequency | b evicted (re-touched a survives), x and d retained");

        // Missing key.
        string? missing = cache.Get(99);
        Check(8, missing == null, "get(missing) | Expected: null, Got: " + S(missing));

        return failures > 0 ? 1 : 0;
    }
}
