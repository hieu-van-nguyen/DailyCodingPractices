/*
 * This problem was asked by Microsoft.
 *
 * Implement the singleton pattern with a twist. First, instead of storing
 * one instance, store two instances. And in every even call of
 * getInstance(), return the first instance and in every odd call of
 * getInstance(), return the second instance
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading;

namespace Dcp_design_patterns_TwoInstanceSingleton;

/// <summary>
/// Holds at most two instances for the whole class and alternates between them on every <see cref="GetInstance"/> call.
///
/// Parity convention: calls are numbered from 0, so the 1st call is call 0 (even) and returns the first instance,
/// the 2nd call returns the second, and so on. (Numbering from 1 would simply swap which instance comes first.)
///
/// Instances are created lazily, only when their slot is first needed. The class lock makes the call counter and
/// creation thread-safe, so exactly two instances ever exist even under concurrent callers.
///
/// Time Complexity: O(1) per call
/// Space Complexity: O(1)
/// </summary>
public sealed class TwoInstanceSingleton
{
    internal static readonly TwoInstanceSingleton?[] instances = { null, null };
    private static long calls = 0;
    private static readonly object classLock = new object();

    private readonly int slot;

    // Use GetInstance(); the private constructor keeps callers from bypassing the pattern.
    private TwoInstanceSingleton(int slot)
    {
        this.slot = slot;
    }

    /// <summary>Which of the two slots (0 = first, 1 = second) this instance occupies.</summary>
    public int Slot => slot;

    public static TwoInstanceSingleton GetInstance()
    {
        lock (classLock)
        {
            int index = (int)(calls % 2);
            calls++;
            TwoInstanceSingleton? existing = instances[index];
            if (existing == null)
            {
                existing = new TwoInstanceSingleton(index);
                instances[index] = existing;
            }
            return existing;
        }
    }

    /// <summary>Test helper: forget all instances and the call counter.</summary>
    internal static void Reset()
    {
        lock (classLock)
        {
            instances[0] = null;
            instances[1] = null;
            calls = 0;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // One class, five consecutive calls (the alternation is global state, so a fresh object per case would
        // hide a broken implementation).
        TwoInstanceSingleton.Reset();
        List<TwoInstanceSingleton> got = new List<TwoInstanceSingleton>();
        for (int i = 0; i < 5; i++)
        {
            got.Add(TwoInstanceSingleton.GetInstance());
        }

        List<int> slots = new List<int>();
        foreach (TwoInstanceSingleton instance in got)
        {
            slots.Add(instance.Slot);
        }
        Check(1, slots.SequenceEqual(new[] { 0, 1, 0, 1, 0 }),
            "five calls alternate first/second | Expected: [0, 1, 0, 1, 0], Got: [" + string.Join(", ", slots) + "]");

        bool samePattern = ReferenceEquals(got[0], got[2]) && ReferenceEquals(got[2], got[4])
            && ReferenceEquals(got[1], got[3]);
        Check(2, samePattern, "even calls share one object, odd calls the other");

        Check(3, !ReferenceEquals(got[0], got[1]), "the two instances are distinct objects");

        TwoInstanceSingleton.Reset();
        HashSet<TwoInstanceSingleton> unique = new HashSet<TwoInstanceSingleton>(ReferenceEqualityComparer.Instance);
        for (int j = 0; j < 20; j++)
        {
            unique.Add(TwoInstanceSingleton.GetInstance());
        }
        Check(4, unique.Count == 2, "only two instances ever exist over 20 calls | Expected: 2, Got: " + unique.Count);

        TwoInstanceSingleton.Reset();
        TwoInstanceSingleton.GetInstance();
        bool lazy = TwoInstanceSingleton.instances[0] != null && TwoInstanceSingleton.instances[1] == null;
        Check(5, lazy, "second instance not created until needed");

        // 10 threads x 10 calls = 100 calls. Whatever the interleaving, the lock makes the counter alternate
        // globally: each slot is returned exactly 50 times and only two objects are ever created.
        TwoInstanceSingleton.Reset();
        List<TwoInstanceSingleton> results = new List<TwoInstanceSingleton>();
        List<Thread> threads = new List<Thread>();
        for (int t = 0; t < 10; t++)
        {
            Thread worker = new Thread(() =>
            {
                for (int k = 0; k < 10; k++)
                {
                    TwoInstanceSingleton got1 = TwoInstanceSingleton.GetInstance();
                    lock (results)
                    {
                        results.Add(got1);
                    }
                }
            });
            threads.Add(worker);
            worker.Start();
        }
        foreach (Thread joined in threads)
        {
            joined.Join();
        }
        int[] perSlot = new int[2];
        HashSet<TwoInstanceSingleton> distinct = new HashSet<TwoInstanceSingleton>(ReferenceEqualityComparer.Instance);
        foreach (TwoInstanceSingleton item in results)
        {
            perSlot[item.Slot]++;
            distinct.Add(item);
        }
        bool ok = perSlot[0] == 50 && perSlot[1] == 50 && distinct.Count == 2;
        Check(6, ok, "thread-safe: 100 concurrent calls | Expected: {0: 50, 1: 50}, Got: {0: " + perSlot[0] + ", 1: "
            + perSlot[1] + "}");

        return failures > 0 ? 1 : 0;
    }
}
