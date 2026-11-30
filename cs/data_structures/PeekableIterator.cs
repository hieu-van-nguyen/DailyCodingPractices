/*
 * This problem was asked by Google.
 *
 * Given an iterator with methods next() and hasNext(), create a wrapper
 * iterator, PeekableIterator (named PeekableInterface in the original prompt),
 * which also implements peek(). peek shows the next element that would be
 * returned on next().
 *
 * Here is the interface:
 *
 * public class PeekableIterator<T> {
 *     public PeekableIterator(Iterator<T> iterator) { }
 *     public T peek() { }
 *     public T next() { }
 *     public boolean hasNext() { }
 * }
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_data_structures_PeekableIterator;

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
/// Wraps an iterator and buffers at most one element. Peek() pulls the next element out of the underlying
/// iterator into the buffer (only if the buffer is empty) and returns it without consuming it; Next() returns the
/// buffered element if there is one, otherwise reads straight from the underlying iterator. Repeated Peek() calls
/// therefore return the same value and never advance the iteration.
///
/// Peek() and Next() throw NoSuchElementException (the Python StopIteration) when the iterator is
/// exhausted. A private sentinel marks "buffer empty", so null elements are handled correctly.
///
/// Time Complexity: O(1) per operation
/// Space Complexity: O(1)
/// </summary>
public class PeekableIterator<T> : IJavaIterator<T>
{
    private static readonly object Empty = new object();

    private readonly IJavaIterator<T> iterator;
    private object? buffer = Empty;

    public PeekableIterator(IJavaIterator<T> iterator)
    {
        this.iterator = iterator;
    }

    /// <summary>Returns the element Next() would return, without consuming it.</summary>
    public T Peek()
    {
        if (ReferenceEquals(buffer, Empty))
        {
            buffer = iterator.Next();
        }
        return (T)buffer!;
    }

    public T Next()
    {
        if (!ReferenceEquals(buffer, Empty))
        {
            T item = (T)buffer!;
            buffer = Empty;
            return item;
        }
        return iterator.Next();
    }

    public bool HasNext()
    {
        return !ReferenceEquals(buffer, Empty) || iterator.HasNext();
    }
}

// --- Test Suite ---

/// <summary>The underlying iterator the prompt assumes: Next() and HasNext().</summary>
public sealed class ListIterator<E> : IJavaIterator<E>
{
    private readonly List<E> items;
    private int position = 0;

    public ListIterator(IEnumerable<E> items)
    {
        this.items = new List<E>(items);
    }

    public bool HasNext()
    {
        return position < items.Count;
    }

    public E Next()
    {
        if (!HasNext())
        {
            throw new NoSuchElementException();
        }
        return items[position++];
    }
}

/// <summary>Adapts a .NET enumerator (the counterpart of a java.util.Iterator) to IJavaIterator with one-element lookahead.</summary>
public sealed class EnumeratorIterator<E> : IJavaIterator<E>
{
    private readonly IEnumerator<E> enumerator;
    private bool prefetched = false;
    private bool available = false;

    public EnumeratorIterator(IEnumerator<E> enumerator)
    {
        this.enumerator = enumerator;
    }

    public bool HasNext()
    {
        if (!prefetched)
        {
            available = enumerator.MoveNext();
            prefetched = true;
        }
        return available;
    }

    public E Next()
    {
        if (!HasNext())
        {
            throw new NoSuchElementException();
        }
        prefetched = false;
        return enumerator.Current;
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items.Select(x => x == null ? "null" : Convert.ToString(x, CultureInfo.InvariantCulture))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        PeekableIterator<int> p = new PeekableIterator<int>(new ListIterator<int>(new List<int> { 1, 2, 3 }));

        // peek, peek, next, peek, next -- the double peek is the discriminator for an implementation that
        // advances on peek().
        List<int> sequence = new List<int>();
        sequence.Add(p.Peek());
        sequence.Add(p.Peek());
        sequence.Add(p.Next());
        sequence.Add(p.Peek());
        sequence.Add(p.Next());
        Check(1, sequence.SequenceEqual(new[] { 1, 1, 1, 2, 2 }),
                "peek,peek,next,peek,next | Expected: [1, 1, 1, 2, 2], Got: " + Fmt(sequence));

        Check(2, p.HasNext() && p.Next() == 3, "last element still available");
        Check(3, !p.HasNext(), "hasNext false once exhausted");

        try
        {
            p.Peek();
            Check(4, false, "peek() when exhausted | Expected: NoSuchElementException, Got: no exception");
        }
        catch (NoSuchElementException)
        {
            Check(4, true, "peek() when exhausted throws NoSuchElementException");
        }
        try
        {
            p.Next();
            Check(5, false, "next() when exhausted | Expected: NoSuchElementException, Got: no exception");
        }
        catch (NoSuchElementException)
        {
            Check(5, true, "next() when exhausted throws NoSuchElementException");
        }

        PeekableIterator<int> q = new PeekableIterator<int>(new ListIterator<int>(new List<int> { 10, 20 }));
        bool ok = q.HasNext() && q.Peek() == 10 && q.HasNext() && q.Next() == 10;
        Check(6, ok, "hasNext is true with a peeked element buffered");

        // peek of the final element, then hasNext must still be true until consumed.
        q.Peek();
        ok = q.HasNext() && q.Next() == 20 && !q.HasNext();
        Check(7, ok, "final element peeked, then consumed");

        PeekableIterator<int> r = new PeekableIterator<int>(new ListIterator<int>(new List<int>()));
        Check(8, !r.HasNext(), "empty iterator");

        PeekableIterator<int?> s = new PeekableIterator<int?>(new ListIterator<int?>(new List<int?> { null, 0 }));
        List<int?> seen = new List<int?>();
        seen.Add(s.Peek());
        seen.Add(s.Next());
        seen.Add(s.Peek());
        seen.Add(s.Next());
        Check(9, seen.SequenceEqual(new int?[] { null, null, 0, 0 }) && !s.HasNext(),
                "null and 0 elements are not mistaken for 'empty' | Got: " + Fmt(seen));

        // Extra Java case: a peeked element is not lost when the iterator is used as a plain iterator.
        IEnumerable<string> letters = new List<string> { "a", "b", "c" };
        PeekableIterator<string> words = new PeekableIterator<string>(new EnumeratorIterator<string>(letters.GetEnumerator()));
        words.Peek();
        StringBuilder joined = new StringBuilder();
        while (words.HasNext())
        {
            joined.Append(words.Next());
        }
        Check(10, joined.ToString() == "abc", "wrapping a java.util.Iterator after a peek still yields every element | Got: " + joined);

        return failures > 0 ? 1 : 0;
    }
}
