/*
 * This problem was asked by Netflix.
 *
 * Implement a queue using a set of fixed-length arrays.
 *
 * The queue should support enqueue, dequeue, and getSize operations.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_data_structures_QueueFromFixedArrays;

/// <summary>Stand-in for java.util.NoSuchElementException.</summary>
public class NoSuchElementException : Exception
{
    public NoSuchElementException()
    {
    }

    public NoSuchElementException(string message) : base(message)
    {
    }
}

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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (double)(1L << 53));
    }
}

/// <summary>
/// A linked chain of fixed-length arrays ("blocks") -- the C# port of the Python FixedArrayQueue. Every
/// block is an array of exactly blockSize slots, created once and never resized, plus a link to the next block.
/// - enqueue writes at the tail position of the last block; when that block is full a new fixed-length block is
///   linked on.
/// - dequeue reads from the head position of the first block, clears the slot, and drops the block once all of
///   its slots are consumed (it is then garbage collected, so memory follows the queue size).
/// - when the queue becomes empty both positions are reset so the remaining block is reused.
/// At most ceil(size / blockSize) + 1 blocks exist at any time. The size is tracked explicitly, so null is a
/// perfectly valid item.
///
/// Time Complexity: O(1) per operation (amortised over the cheap block allocation)
/// Space Complexity: O(n) for n queued items
/// </summary>
public class QueueFromFixedArrays<T>
{
    private sealed class Block
    {
        public readonly object?[] Slots;
        public Block? Next;

        public Block(int size)
        {
            this.Slots = new object?[size];
        }
    }

    private readonly int blockSize;
    private Block head;
    private Block tail;
    private int headIndex;      // next slot to read in the head block
    private int tailIndex;      // next slot to write in the tail block
    private int size;

    public QueueFromFixedArrays() : this(4)
    {
    }

    /// <summary>Throws ArgumentException unless blockSize is at least 1.</summary>
    public QueueFromFixedArrays(int blockSize)
    {
        if (blockSize < 1)
        {
            throw new ArgumentException("block_size must be a positive integer");
        }
        this.blockSize = blockSize;
        Block first = new Block(blockSize);
        this.head = first;
        this.tail = first;
    }

    public void Enqueue(T item)
    {
        if (tailIndex == blockSize)
        {
            Block block = new Block(blockSize);
            tail.Next = block;
            tail = block;
            tailIndex = 0;
        }
        tail.Slots[tailIndex] = item;
        tailIndex++;
        size++;
    }

    /// <summary>Removes and returns the oldest item; throws NoSuchElementException when the queue is empty.</summary>
    public T Dequeue()
    {
        if (size == 0)
        {
            throw new NoSuchElementException("dequeue from an empty queue");
        }
        object?[] array = head.Slots;
        T item = (T)array[headIndex]!;
        array[headIndex] = null;                      // do not keep the item alive
        headIndex++;
        size--;
        if (size == 0)
        {
            head = tail;                              // reuse the last block from the start
            headIndex = 0;
            tailIndex = 0;
        }
        else if (headIndex == blockSize)
        {
            head = head.Next!;
            headIndex = 0;
        }
        return item;
    }

    public int GetSize()
    {
        return size;
    }

    /// <summary>Lengths of the arrays currently in use (all equal to blockSize).</summary>
    public List<int> BlockLengths()
    {
        List<int> lengths = new List<int>();
        for (Block? block = head; block != null; block = block.Next)
        {
            lengths.Add(block.Slots.Length);
        }
        return lengths;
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

    private static int PollFirst(LinkedList<int> deque)
    {
        int first = deque.First!.Value;
        deque.RemoveFirst();
        return first;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        QueueFromFixedArrays<int> queue = new QueueFromFixedArrays<int>(3);
        for (int value = 1; value <= 8; value++)
        {
            queue.Enqueue(value);
        }
        List<int> first = new List<int>();
        for (int dequeueIndex = 0; dequeueIndex < 3; dequeueIndex++)
        {
            first.Add(queue.Dequeue());
        }
        Check(1, first.SequenceEqual(new[] { 1, 2, 3 }) && queue.GetSize() == 5,
                "enqueue 1..8 then dequeue 3 (FIFO order, size 5) | Got: " + Fmt(first) + ", size " + queue.GetSize());

        QueueFromFixedArrays<int> fresh = new QueueFromFixedArrays<int>();
        bool ok = fresh.GetSize() == 0;
        try
        {
            fresh.Dequeue();
            ok = false;
        }
        catch (NoSuchElementException)
        {
            // expected
        }
        Check(2, ok, "a new queue has size 0 and dequeue on it throws NoSuchElementException");

        QueueFromFixedArrays<object?> mixed = new QueueFromFixedArrays<object?>(2);
        object?[] items = { null, 0, false, "", null };
        foreach (object? item in items)
        {
            mixed.Enqueue(item);
        }
        object?[] got = new object?[items.Length];
        for (int gotIndex = 0; gotIndex < got.Length; gotIndex++)
        {
            got[gotIndex] = mixed.Dequeue();
        }
        bool same = true;
        for (int sameIndex = 0; sameIndex < items.Length; sameIndex++)
        {
            same &= object.Equals(items[sameIndex], got[sameIndex])
                    && (items[sameIndex] == null || items[sameIndex]!.GetType() == got[sameIndex]!.GetType());
        }
        Check(3, same, "null, 0, false and \"\" are real items, returned with their types (size is tracked, not "
                + "inferred from slots) | Got: " + Fmt(got));

        List<int> accepted = new List<int>();
        foreach (int invalid in new[] { 0, -1, int.MinValue })
        {
            try
            {
                new QueueFromFixedArrays<int>(invalid);
                accepted.Add(invalid);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        // The Python test also feeds 2.5, "3", True and None; those wrong types cannot be expressed with an int parameter.
        Check(4, accepted.Count == 0, "invalid block sizes throw ArgumentException | Accepted: " + Fmt(accepted));

        int testNumber = 4;
        foreach (int blockSize in new[] { 1, 2, 3, 7, 64 })
        {
            testNumber++;
            JavaRandom rng = new JavaRandom(160 + blockSize);
            QueueFromFixedArrays<int> q = new QueueFromFixedArrays<int>(blockSize);
            LinkedList<int> oracle = new LinkedList<int>();
            string? bad = null;
            for (int step = 0; step < 6000; step++)
            {
                if (oracle.Count > 0 && rng.NextDouble() < 0.48)
                {
                    if (q.Dequeue() != PollFirst(oracle))
                    {
                        bad = "dequeue differs at step " + step;
                        break;
                    }
                }
                else
                {
                    int value = rng.NextInt(100);
                    q.Enqueue(value);
                    oracle.AddLast(value);
                }
                List<int> lengths = q.BlockLengths();
                bool allFixed = true;
                foreach (int length in lengths)
                {
                    allFixed &= length == blockSize;
                }
                if (q.GetSize() != oracle.Count || lengths.Count > (oracle.Count + blockSize - 1) / blockSize + 1
                        || !allFixed)
                {
                    bad = "size or block invariant broken at step " + step;
                    break;
                }
            }
            string badText = bad ?? "";
            Check(testNumber, bad == null, $"block size {blockSize}: 6000 seeded random operations match "
                    + "a deque (LinkedList); every block stays a fixed-length array and the block count stays within "
                    + $"ceil(size/{blockSize}) + 1 | {badText}");
        }

        testNumber++;
        QueueFromFixedArrays<int> big = new QueueFromFixedArrays<int>(4);
        for (int value = 0; value < 10_000; value++)
        {
            big.Enqueue(value);
        }
        int peak = big.BlockLengths().Count;
        bool drainedInOrder = true;
        for (int value = 0; value < 10_000; value++)
        {
            drainedInOrder &= big.Dequeue() == value;
        }
        Check(testNumber, drainedInOrder && peak == 2500 && big.BlockLengths().Count == 1 && big.GetSize() == 0,
                "10000 items use 2500 blocks and drain back to one reusable block | Peak " + peak + ", now "
                        + big.BlockLengths().Count);

        testNumber++;
        QueueFromFixedArrays<int> steady = new QueueFromFixedArrays<int>(4);
        int most = 0;
        for (int value = 0; value < 100_000; value++)
        {
            steady.Enqueue(value);
            if (value >= 2)
            {
                steady.Dequeue();
            }
            most = Math.Max(most, steady.BlockLengths().Count);
        }
        Check(testNumber, most <= 2 && steady.GetSize() == 2,
                "100000 enqueue/dequeue pairs on a queue of about 2 items never use more than 2 blocks (memory does "
                        + "not grow with traffic) | Max blocks: " + most);

        return failures > 0 ? 1 : 0;
    }
}
