/*
 * This problem was asked by Google.
 *
 * Implement an LRU (Least Recently Used) cache. It should be able to be
 * initialized with a cache size n, and contain the following methods:
 *
 * set(key, value): sets key to value. If there are already n items in the
 * cache and we are adding a new item, then it should also remove the least
 * recently used item.
 * get(key): gets the value at key. If no such key exists, return null.
 * Each operation should run in O(1) time.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_cache_LruCache;

public class LruCache<K, V> where K : notnull
{
    private readonly int capacity;

    // Insertion-ordered map (Java's LinkedHashMap): a linked list for order plus a dictionary of its nodes.
    private readonly LinkedList<KeyValuePair<K, V>> order = new LinkedList<KeyValuePair<K, V>>();
    private readonly Dictionary<K, LinkedListNode<KeyValuePair<K, V>>> cache =
            new Dictionary<K, LinkedListNode<KeyValuePair<K, V>>>();

    /// <summary>
    /// Backed by an insertion-ordered map (linked list + dictionary, like Java's LinkedHashMap), which maintains
    /// insertion order and supports O(1) move-to-end (remove and re-insert) and O(1) removal of the front entry --
    /// exactly what is needed to track recency without a manual doubly linked list of our own.
    ///
    /// get(key): O(1) -- move the accessed key to the "most recent" end.
    /// set(key, value): O(1) -- update/insert, then evict the front (least recently used) entry if the cache is
    /// over capacity.
    ///
    /// Time Complexity: O(1) for both get and set
    /// Space Complexity: O(n)
    /// </summary>
    public LruCache(int n)
    {
        this.capacity = n;
    }

    private void Put(K key, V value)
    {
        cache[key] = order.AddLast(new KeyValuePair<K, V>(key, value));
    }

    /// <summary>
    /// Returns the value for the key (marking it most recently used), or null if there is no such key.
    /// (Use a nullable V, e.g. <c>int?</c>, when V is a value type so that "missing" is distinguishable.)
    /// </summary>
    public V? Get(K key)
    {
        if (!cache.TryGetValue(key, out LinkedListNode<KeyValuePair<K, V>>? node))
        {
            return default;
        }
        V value = node.Value.Value;
        order.Remove(node);
        cache.Remove(key);
        Put(key, value);
        return value;
    }

    /// <summary>Sets key to value (marking it most recently used), evicting the least recently used entry if over capacity.</summary>
    public void Set(K key, V value)
    {
        if (cache.TryGetValue(key, out LinkedListNode<KeyValuePair<K, V>>? existing))
        {
            order.Remove(existing);
            cache.Remove(key);
        }
        Put(key, value);
        if (cache.Count > capacity)
        {
            LinkedListNode<KeyValuePair<K, V>> oldest = order.First!;
            order.RemoveFirst();
            cache.Remove(oldest.Value.Key);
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

    private static string S(string? s)
    {
        return s ?? "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        LruCache<int, string> cache = new LruCache<int, string>(2);
        cache.Set(1, "a");
        cache.Set(2, "b");
        string? result1 = cache.Get(1);
        Check(1, "a" == result1, "get(1) | Expected: a, Got: " + S(result1));

        // Test 1's get(1) above already made 2 the LRU; inserting 3 should evict 2, not 1.
        cache.Set(3, "c");
        string? result = cache.Get(2);
        Check(2, result == null, "get(2) after eviction | Expected: null, Got: " + S(result));

        result = cache.Get(1);
        Check(3, "a" == result, "get(1) survives | Expected: a, Got: " + S(result));

        result = cache.Get(3);
        Check(4, "c" == result, "get(3) | Expected: c, Got: " + S(result));

        // Missing key.
        result = cache.Get(99);
        Check(5, result == null, "get(missing) | Expected: null, Got: " + S(result));

        // Overwriting an existing key updates its value and refreshes recency.
        // (V is int? so that a missing key yields null, like Java's Integer.)
        LruCache<string, int?> cache2 = new LruCache<string, int?>(2);
        cache2.Set("x", 1);
        cache2.Set("y", 2);
        cache2.Set("x", 100);   // 'x' now most recent
        cache2.Set("z", 3);     // evicts 'y', not 'x'
        Check(6, cache2.Get("y") == null && cache2.Get("x") == 100
                && cache2.Get("z") == 3, "Overwrite refreshes recency");

        return failures > 0 ? 1 : 0;
    }
}
