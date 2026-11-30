/*
 * This problem was asked by Facebook.
 *
 * You have a large array with most of the elements as zero.
 *
 * Use a more space-efficient data structure, SparseArray, that implements
 * the same interface:
 *
 * - init(arr, size): initialize with the original large array and size.
 * - set(i, val): updates index at i with val.
 * - get(i): gets the value at index i
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_data_structures_SparseArray;

/// <summary>
/// Stores only the non-zero entries in a map {index: value}; every other index is implicitly 0. Setting a position
/// to 0 removes its entry, so memory stays proportional to the number of non-zeros. The constructor plays the role
/// of init(arr, size): it copies the first size elements of arr (fewer if arr is shorter).
///
/// Indices outside [0, size) throw IndexOutOfRangeException, like a real array.
///
/// Time Complexity: O(1) average for get/set; O(size) for init (one scan)
/// Space Complexity: O(k), where k is the number of non-zero elements
/// </summary>
public class SparseArray
{
    private readonly int size;
    private readonly Dictionary<int, long> values = new Dictionary<int, long>();

    /// <summary>A negative size throws ArgumentException.</summary>
    public SparseArray(long[] arr, int size)
    {
        if (size < 0)
        {
            throw new ArgumentException("size must be non-negative");
        }
        this.size = size;
        int limit = Math.Min(arr.Length, size);
        for (int i = 0; i < limit; i++)
        {
            if (arr[i] != 0)
            {
                values[i] = arr[i];
            }
        }
    }

    public int Size()
    {
        return size;
    }

    /// <summary>Number of entries actually stored (the non-zero elements).</summary>
    public int StoredCount()
    {
        return values.Count;
    }

    private void CheckIndex(int i)
    {
        if (i < 0 || i >= size)
        {
            throw new IndexOutOfRangeException("index " + i + " out of range for size " + size);
        }
    }

    public void Set(int i, long val)
    {
        CheckIndex(i);
        if (val == 0)
        {
            values.Remove(i);
        }
        else
        {
            values[i] = val;
        }
    }

    public long Get(int i)
    {
        CheckIndex(i);
        return values.TryGetValue(i, out long found) ? found : 0L;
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

        long[] arr = new long[1000];
        arr[3] = 7;
        arr[500] = -2;
        arr[999] = 9;
        SparseArray sparse = new SparseArray(arr, 1000);

        Check(1, sparse.Get(3) == 7 && sparse.Get(500) == -2 && sparse.Get(999) == 9, "non-zero values read back");
        Check(2, sparse.Get(0) == 0 && sparse.Get(998) == 0, "untouched indices are 0");
        Check(3, sparse.StoredCount() == 3, "only 3 entries stored for 1000 slots | Got: " + sparse.StoredCount());

        sparse.Set(10, 5);
        Check(4, sparse.Get(10) == 5 && sparse.StoredCount() == 4, "set a new non-zero value");

        sparse.Set(3, 0);
        Check(5, sparse.Get(3) == 0 && sparse.StoredCount() == 3, "setting 0 frees the entry");

        sparse.Set(500, 11);
        Check(6, sparse.Get(500) == 11, "overwrite existing value");

        // The Python test numbers both out-of-range checks 7; here they are numbered consecutively.
        try
        {
            sparse.Get(1000);
            Check(7, false, "get(1000) | Expected: IndexOutOfRangeException, Got: no exception");
        }
        catch (IndexOutOfRangeException)
        {
            Check(7, true, "get(1000) throws IndexOutOfRangeException");
        }
        try
        {
            sparse.Set(-1, 1);
            Check(8, false, "set(-1, 1) | Expected: IndexOutOfRangeException, Got: no exception");
        }
        catch (IndexOutOfRangeException)
        {
            Check(8, true, "set(-1, 1) throws IndexOutOfRangeException");
        }

        SparseArray shorter = new SparseArray(new long[] { 1, 0, 2, 3 }, 2);
        Check(9, shorter.Size() == 2 && shorter.Get(0) == 1 && shorter.Get(1) == 0 && shorter.StoredCount() == 1,
                "size smaller than arr truncates");

        SparseArray longer = new SparseArray(new long[] { 4 }, 3);
        bool ok = longer.Size() == 3 && longer.Get(0) == 4 && longer.Get(2) == 0;
        try
        {
            new SparseArray(new long[0], -1);
            ok = false;
        }
        catch (ArgumentException)
        {
            // expected
        }
        Check(10, ok, "size larger than arr pads with zeros, and a negative size throws ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
