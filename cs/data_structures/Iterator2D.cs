/*
 * This problem was asked by Uber.
 *
 * Implement a 2D iterator class. It will be initialized with an array of
 * arrays, and should implement the following methods:
 *
 * next(): returns the next element in the array of arrays. If there are no
 * more elements, raise an exception.
 * hasNext(): returns whether or not the iterator still has elements left.
 * For example, given the input [[1, 2], [3], [], [4, 5, 6]], calling
 * next() repeatedly should output 1, 2, 3, 4, 5, 6.
 *
 * Do not use flatten or otherwise clone the arrays. Some of the arrays can
 * be empty
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_data_structures_Iterator2D;

/// <summary>Stand-in for java.util.NoSuchElementException (the Python StopIteration).</summary>
public class NoSuchElementException : Exception
{
    public NoSuchElementException()
    {
    }

    public NoSuchElementException(string message) : base(message)
    {
    }
}

/// <summary>Stand-in for java.util.Iterator: HasNext() and Next() (Next throws when exhausted).</summary>
public interface IJavaIterator<T>
{
    bool HasNext();

    T Next();
}

/// <summary>
/// Holds a reference to the original list of lists plus two cursors: which row we're in and which column inside
/// it. Nothing is copied or flattened -- elements are read straight from the caller's lists when asked for -- so
/// changes the caller makes before the cursor reaches a row are visible.
///
/// Advance moves the cursors forward past any exhausted or empty rows, leaving them on a real element
/// (or past the last row). HasNext() and Next() both call it, so empty rows anywhere (leading, trailing,
/// consecutive) are skipped.
///
/// Next() throws NoSuchElementException (the Python StopIteration) when nothing is left. The class
/// implements IJavaIterator, so it also works in generic iterator code.
///
/// Time Complexity: O(1) amortized per call (each empty row is skipped once over the iterator's lifetime)
/// Space Complexity: O(1)
/// </summary>
public class Iterator2D<T> : IJavaIterator<T>
{
    private readonly IReadOnlyList<IReadOnlyList<T>> arrays;
    private int row = 0;
    private int col = 0;

    public Iterator2D(IReadOnlyList<IReadOnlyList<T>> arrays)
    {
        this.arrays = arrays;
    }

    private void Advance()
    {
        while (row < arrays.Count && col >= arrays[row].Count)
        {
            row++;
            col = 0;
        }
    }

    public bool HasNext()
    {
        Advance();
        return row < arrays.Count;
    }

    public T Next()
    {
        if (!HasNext())
        {
            throw new NoSuchElementException("no more elements");
        }
        T item = arrays[row][col];
        col++;
        return item;
    }

    /// <summary>Collects everything the iterator still holds, in order.</summary>
    public static List<T> Drain(Iterator2D<T> iterator)
    {
        List<T> values = new List<T>();
        while (iterator.HasNext())
        {
            values.Add(iterator.Next());
        }
        return values;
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

    private static string Show(object? item)
    {
        if (item == null)
        {
            return "null";
        }
        if (item is bool flag)
        {
            return flag ? "true" : "false";
        }
        return Convert.ToString(item, CultureInfo.InvariantCulture) ?? "";
    }

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items.Select(x => Show(x))) + "]";
    }

    private static List<IReadOnlyList<T>> Rows<T>(params IReadOnlyList<T>[] rows)
    {
        List<IReadOnlyList<T>> result = new List<IReadOnlyList<T>>();
        foreach (IReadOnlyList<T> row in rows)
        {
            result.Add(row);
        }
        return result;
    }

    private static List<int> L(params int[] items)
    {
        return new List<int>(items);
    }

    private static List<T> Drain<T>(Iterator2D<T> iterator)
    {
        return Iterator2D<T>.Drain(iterator);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<int> result = Drain(new Iterator2D<int>(Rows<int>(L(1, 2), L(3), L(), L(4, 5, 6))));
        Check(1, result.SequenceEqual(new[] { 1, 2, 3, 4, 5, 6 }), "prompt example | Expected: [1, 2, 3, 4, 5, 6], Got: " + Fmt(result));

        // Leading, trailing and consecutive empty rows.
        result = Drain(new Iterator2D<int>(Rows<int>(L(), L(1), L(), L(),
                L(2), L())));
        Check(2, result.SequenceEqual(new[] { 1, 2 }), "leading/trailing/consecutive empty rows | Expected: [1, 2], Got: " + Fmt(result));

        Check(3, Drain(new Iterator2D<int>(new List<IReadOnlyList<int>>())).Count == 0, "no rows at all");
        Check(4, Drain(new Iterator2D<int>(Rows<int>(L(), L(), L()))).Count == 0,
                "only empty rows");

        // Interleaving hasNext/next, and calling hasNext repeatedly, must not skip elements.
        Iterator2D<int> it = new Iterator2D<int>(Rows<int>(L(1), L(), L(2, 3)));
        List<object?> seen = new List<object?>();
        seen.Add(it.HasNext());
        seen.Add(it.HasNext());
        seen.Add(it.Next());
        seen.Add(it.HasNext());
        seen.Add(it.Next());
        seen.Add(it.Next());
        seen.Add(it.HasNext());
        object?[] expectedSeen = { true, true, 1, true, 2, 3, false };
        Check(5, seen.SequenceEqual(expectedSeen), "repeated hasNext is idempotent | Got: " + Fmt(seen));

        Iterator2D<int> single = new Iterator2D<int>(Rows<int>(L(7)));
        single.Next();
        try
        {
            single.Next();
            Check(6, false, "next() when exhausted | Expected: NoSuchElementException, Got: no exception");
        }
        catch (NoSuchElementException)
        {
            Check(6, true, "next() when exhausted throws NoSuchElementException");
        }

        // Not flattened / cloned: rows appended to *after* construction, but before the cursor gets there, still
        // show up. A flattening implementation would have snapshotted the data in the constructor.
        List<List<int>> arrays = new List<List<int>>();
        arrays.Add(new List<int>(L(1)));
        arrays.Add(new List<int>(L(2)));
        Iterator2D<int> lazy = new Iterator2D<int>(arrays);
        arrays[1].Add(3);
        arrays.Add(new List<int>(L(4)));
        result = Drain(lazy);
        Check(7, result.SequenceEqual(new[] { 1, 2, 3, 4 }),
                "reads the caller's lists lazily (no flatten/clone) | Expected: [1, 2, 3, 4], Got: " + Fmt(result));

        // Falsy-like elements (0, false, empty string and null) are real elements.
        List<object?> falsy = Drain(new Iterator2D<object?>(Rows<object?>(
                new List<object?> { 0, null }, new List<object?> { false, "" })));
        object?[] expectedFalsy = { 0, null, false, "" };
        Check(8, falsy.SequenceEqual(expectedFalsy), "falsy values (0, null, false, \"\") are returned | Got: " + Fmt(falsy));

        // Extra Java cases: use as a plain iterator interface, and a very large input with many empty rows.
        IJavaIterator<int> asIterator = new Iterator2D<int>(Rows<int>(L(1, 2), L(), L(3)));
        int sum = 0;
        while (asIterator.HasNext())
        {
            sum += asIterator.Next();
        }
        Check(9, sum == 6, "works through the java.util.Iterator interface | Sum: " + sum);

        List<IReadOnlyList<int>> large = new List<IReadOnlyList<int>>();
        for (int i = 0; i < 100_000; i++)
        {
            large.Add(i % 1000 == 999 ? L(i) : L());
        }
        List<int> largeResult = Drain(new Iterator2D<int>(large));
        Check(10, largeResult.Count == 100 && largeResult[0] == 999 && largeResult[99] == 99_999,
                "100000 rows (mostly empty) are skipped iteratively | Got size: " + largeResult.Count);

        return failures > 0 ? 1 : 0;
    }
}
