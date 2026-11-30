/*
 * This problem was asked by Amazon.
 *
 * Implement a stack API using only a heap. A stack implements the
 * following methods:
 *
 * push(item), which adds an element to the stack
 * pop(), which removes and returns the most recently added element (or
 * throws an error if there is nothing on the stack)
 * Recall that a heap has the following operations:
 *
 * push(item), which adds a new key to the heap
 * pop(), which removes and returns the max value of the heap
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_heap_StackUsingHeap;

/// <summary>Thrown when popping from an empty structure (Java: NoSuchElementException).</summary>
public sealed class NoSuchElementException : Exception
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

public static class StackUsingHeap
{
    /// <summary>
    /// The only structure the stack may use: push(item) and pop() returning the maximum. It is a thin wrapper over
    /// a PriorityQueue with a reversed comparer (.NET's PriorityQueue is a min-heap by default). The
    /// heap holds plain long keys.
    /// </summary>
    public sealed class MaxHeap
    {
        private readonly PriorityQueue<long, long> data = new PriorityQueue<long, long>(
            Comparer<long>.Create((a, b) => b.CompareTo(a)));

        public void Push(long item)
        {
            data.Enqueue(item, item);
        }

        /// <summary>Removes and returns the maximum; throws NoSuchElementException when empty.</summary>
        public long Pop()
        {
            if (!data.TryDequeue(out long top, out long _))
            {
                throw new NoSuchElementException("pop from empty heap");
            }
            return top;
        }

        public int Size()
        {
            return data.Count;
        }
    }

    /// <summary>
    /// "Most recently added" must be the maximum, so each pushed element is paired with a strictly increasing
    /// sequence number and the heap is ordered by that number: the newest push always has the largest number and
    /// therefore pops first. The heap itself only ever holds those sequence numbers (keeping its contract: push a
    /// key, pop the max); a map takes each sequence number back to the real value, so the stack can hold
    /// arbitrary, even non-comparable (or null) values.
    ///
    /// Pop() on an empty stack throws NoSuchElementException (Python: IndexError).
    ///
    /// Time Complexity: O(log n) per push/pop
    /// Space Complexity: O(n)
    /// </summary>
    public sealed class HeapStack<T>
    {
        private readonly MaxHeap heap = new MaxHeap();
        private readonly Dictionary<long, T> values = new Dictionary<long, T>();
        private long counter = 0;

        public void Push(T item)
        {
            counter++;
            values[counter] = item;
            heap.Push(counter);
        }

        public T Pop()
        {
            if (heap.Size() == 0)
            {
                throw new NoSuchElementException("pop from empty stack");
            }
            long key = heap.Pop();
            T item = values[key];
            values.Remove(key);
            return item;
        }
    }
}

/// <summary>Exact port of java.util.Random's 48-bit LCG.</summary>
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
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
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
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        StackUsingHeap.HeapStack<string> s = new StackUsingHeap.HeapStack<string>();
        s.Push("a");
        s.Push("b");
        s.Push("c");
        List<string> got = new List<string> { s.Pop(), s.Pop(), s.Pop() };
        Check(1, got.SequenceEqual(new List<string> { "c", "b", "a" }), "LIFO order | Expected: [c, b, a], Got: " + Fmt(got));

        // Interleaved push/pop is the shape that catches an implementation that only works for
        // push-all-then-pop-all.
        StackUsingHeap.HeapStack<int> t = new StackUsingHeap.HeapStack<int>();
        t.Push(1);
        t.Push(2);
        int first = t.Pop();
        t.Push(3);
        t.Push(4);
        List<int> rest = new List<int>();
        for (int i = 0; i < 3; i++)
        {
            rest.Add(t.Pop());
        }
        Check(2, first == 2 && rest.SequenceEqual(new List<int> { 4, 3, 1 }),
            "interleaved push/pop | Expected: 2 then [4, 3, 1], Got: " + first + " then " + Fmt(rest));

        // Values smaller and larger than earlier ones: order is by arrival, not by value (a plain max-heap of the
        // values would get this wrong).
        StackUsingHeap.HeapStack<int> u = new StackUsingHeap.HeapStack<int>();
        foreach (int value in new int[] { 50, 10, 99, 1 })
        {
            u.Push(value);
        }
        List<int> gotU = new List<int>();
        for (int i = 0; i < 4; i++)
        {
            gotU.Add(u.Pop());
        }
        Check(3, gotU.SequenceEqual(new List<int> { 1, 99, 10, 50 }),
            "order follows arrival, not value | Expected: [1, 99, 10, 50], Got: " + Fmt(gotU));

        // Duplicates.
        StackUsingHeap.HeapStack<string> v = new StackUsingHeap.HeapStack<string>();
        v.Push("x");
        v.Push("x");
        Check(4, "x" == v.Pop() && "x" == v.Pop(), "duplicate values both returned");

        bool threw = false;
        try
        {
            new StackUsingHeap.HeapStack<int>().Pop();
        }
        catch (NoSuchElementException)
        {
            threw = true;
        }
        Check(5, threw, "pop on empty throws NoSuchElementException");

        // Emptying the stack and reusing it.
        StackUsingHeap.HeapStack<int> w = new StackUsingHeap.HeapStack<int>();
        w.Push(1);
        w.Pop();
        bool emptied = false;
        try
        {
            w.Pop();
        }
        catch (NoSuchElementException)
        {
            emptied = true;
        }
        w.Push(7);
        Check(6, emptied && w.Pop() == 7, "pop after emptying throws, and the stack is reusable after being emptied");

        // Arbitrary (non-numeric, non-comparable) values work, including null.
        StackUsingHeap.HeapStack<object?> x = new StackUsingHeap.HeapStack<object?>();
        Dictionary<string, int> map = new Dictionary<string, int>();
        map["k"] = 1;
        x.Push(map);
        x.Push(null);
        Check(7, x.Pop() == null && ReferenceEquals(map, x.Pop()), "non-comparable values (map, null)");

        // Larger run against a plain list used as a reference stack.
        JavaRandom rng = new JavaRandom(3);
        StackUsingHeap.HeapStack<int> heapStack = new StackUsingHeap.HeapStack<int>();
        List<int> reference = new List<int>();
        bool ok = true;
        for (int step = 0; step < 500; step++)
        {
            if (reference.Count > 0 && rng.NextDouble() < 0.45)
            {
                if (ok)
                {
                    int poppedValue = heapStack.Pop();
                    int expectedTop = reference[reference.Count - 1];
                    reference.RemoveAt(reference.Count - 1);
                    ok = poppedValue == expectedTop;
                }
            }
            else
            {
                int pushed = rng.NextInt(1001);
                heapStack.Push(pushed);
                reference.Add(pushed);
            }
        }
        Check(8, ok, "500 seeded random operations agree with a plain list stack");

        return failures > 0 ? 1 : 0;
    }
}
