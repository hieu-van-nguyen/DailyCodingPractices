/*
 * This problem was asked by Twitter.
 *
 * You run an e-commerce website and want to record the last N order ids in a
 * log. Implement a data structure to accomplish this, with the following API:
 *
 * record(orderId): adds the orderId to the log
 * getLast(i): gets the ith last element from the log. i is guaranteed to be
 * smaller than or equal to N.
 *
 * You should be as efficient with time and space as possible.
 *
 * Design note: getLast uses 1-based indexing, matching "the 1st last / most
 * recent element" as i=1, up through i=N for the oldest element still
 * retained in the last-N window.
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_circular_buffer_OrderLog;

public class OrderLog<T>
{
    private readonly int capacity;
    private readonly T[] buffer;
    private long totalRecorded = 0;

    /// <summary>
    /// Fixed-size circular buffer of capacity N. Only the most recent N order ids are ever kept; older ones are
    /// overwritten in place. A capacity of zero or less throws <see cref="ArgumentException"/>.
    ///
    /// Time Complexity: O(1) for both record and getLast
    /// Space Complexity: O(N)
    /// </summary>
    public OrderLog(int capacity)
    {
        if (capacity <= 0)
        {
            throw new ArgumentException("capacity must be positive");
        }
        this.capacity = capacity;
        this.buffer = new T[capacity];
    }

    /// <summary>Adds the order id to the log, overwriting the oldest one once N have been recorded.</summary>
    public void Record(T orderId)
    {
        int idx = (int)(totalRecorded % capacity);
        buffer[idx] = orderId;
        totalRecorded++;
    }

    /// <summary>
    /// Returns the ith last order id (1 = most recent). Throws <see cref="ArgumentOutOfRangeException"/> unless
    /// 1 &lt;= i &lt;= min(recorded so far, N).
    /// </summary>
    public T GetLast(int i)
    {
        long available = Math.Min(totalRecorded, (long)capacity);
        if (i < 1 || i > available)
        {
            throw new ArgumentOutOfRangeException(nameof(i), "i must be between 1 and " + available + ", got " + i);
        }

        int idx = (int)((totalRecorded - i) % capacity);
        return buffer[idx];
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

        // Test 1: basic most-recent lookup (i=1).
        OrderLog<int> log = new OrderLog<int>(3);
        foreach (int orderId in new int[] {10, 20, 30, 40, 50})
        {
            log.Record(orderId);
        }
        Check(1, log.GetLast(1) == 50, "most recent lookup (i=1)");

        // Test 2: i=N returns the oldest order still retained (wraparound past capacity has already overwritten
        // 10 and 20).
        Check(2, log.GetLast(3) == 30, "i=N returns the oldest retained order");

        // Test 3: middle index.
        Check(3, log.GetLast(2) == 40, "middle index");

        // Test 4: log with fewer records than capacity.
        OrderLog<int> smallLog = new OrderLog<int>(5);
        smallLog.Record(1);
        smallLog.Record(2);
        Check(4, smallLog.GetLast(1) == 2 && smallLog.GetLast(2) == 1, "log with fewer records than capacity");

        // Test 5: out-of-range i raises.
        bool raised = false;
        try
        {
            smallLog.GetLast(3);
        }
        catch (ArgumentOutOfRangeException)
        {
            raised = true;
        }
        Check(5, raised, "out-of-range i raises ArgumentOutOfRangeException");

        // Test 6: i=0 raises.
        raised = false;
        try
        {
            log.GetLast(0);
        }
        catch (ArgumentOutOfRangeException)
        {
            raised = true;
        }
        Check(6, raised, "i=0 raises ArgumentOutOfRangeException");

        return failures > 0 ? 1 : 0;
    }
}
