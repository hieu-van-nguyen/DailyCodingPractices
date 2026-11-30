/*
 * This problem was asked by Google.
 *
 * A quack is a data structure combining properties of both stacks and queues. It can be viewed as a list of elements written left to right such that three operations are possible:
 *
 * push(x): add a new item x to the left end of the list
 * pop(): remove and return the item on the left end of the list
 * pull(): remove the item on the right end of the list.
 * Implement a quack using three stacks and O(1) additional memory, so that the amortized time for any push, pop, or pull operation is O(1)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_data_structures_Quack;

/// <summary>Stand-in for java.util.NoSuchElementException (the Python IndexError here).</summary>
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
}

/// <summary>
/// Read as a list from left to right, the quack is: left stack (top = left end), then right stack
/// (bottom -> top = left -> right). push and pop work on the left stack, pull on the right stack, so each is O(1)
/// while its stack has items. When one side runs dry, the third (helper) stack lets us rebalance using only stack
/// moves (pop one, push onto another) and a few integer counters (O(1) extra memory): all the items are on the
/// other stack, and we deal the half of them nearest the empty end across to the empty stack, lifting the other
/// half out of the way onto the helper and back. After that both sides hold about half, so at least n/2 cheap
/// operations must happen before the next rebalance of that size: the O(n) rebalance is paid for by those
/// operations, giving O(1) amortised cost (potential = | left size - right size |). The helper is empty between
/// operations.
///
/// pull returns the removed item too (the prompt only says to remove it). pop or pull on an empty quack throws
/// NoSuchElementException (the Python IndexError). Items may be null (the stacks are Lists used only
/// at their end).
///
/// Time Complexity: O(1) amortised for push, pop and pull
/// Space Complexity: O(n) for the items, O(1) beyond the three stacks
/// </summary>
public class Quack<T>
{
    private readonly List<T> left = new List<T>();
    private readonly List<T> right = new List<T>();
    private readonly List<T> helper = new List<T>();
    private long moves = 0;                 // element transfers, to measure the amortised cost

    private void Move(List<T> source, List<T> target)
    {
        T item = source[source.Count - 1];
        source.RemoveAt(source.Count - 1);
        target.Add(item);
        moves++;
    }

    /// <summary>Adds a new item to the left end of the list.</summary>
    public void Push(T item)
    {
        left.Add(item);
    }

    /// <summary>Removes and returns the item on the left end of the list.</summary>
    public T Pop()
    {
        if (left.Count == 0)
        {
            if (right.Count == 0)
            {
                throw new NoSuchElementException("pop from an empty quack");
            }
            Rebalance(right, left);
        }
        T item = left[left.Count - 1];
        left.RemoveAt(left.Count - 1);
        return item;
    }

    /// <summary>Removes and returns the item on the right end of the list.</summary>
    public T Pull()
    {
        if (right.Count == 0)
        {
            if (left.Count == 0)
            {
                throw new NoSuchElementException("pull from an empty quack");
            }
            Rebalance(left, right);
        }
        T item = right[right.Count - 1];
        right.RemoveAt(right.Count - 1);
        return item;
    }

    /// <summary>
    /// Move the half of full that is nearest to the empty side onto empty, keeping the order of
    /// everything. In full that half is the BOTTOM part, because the empty side's end of the list is at
    /// the bottom of the full stack.
    /// </summary>
    private void Rebalance(List<T> full, List<T> empty)
    {
        int n = full.Count;
        int keepTop = n / 2;                            // items staying in `full` (the far half)
        for (int i = 0; i < keepTop; i++)
        {
            Move(full, helper);                         // lift the far half out of the way
        }
        while (full.Count > 0)
        {
            Move(full, empty);                          // deal the near half across (this reverses it, as needed)
        }
        while (helper.Count > 0)
        {
            Move(helper, full);                         // put the far half back, order restored
        }
    }

    /// <summary>Number of items.</summary>
    public int Size()
    {
        return left.Count + right.Count;
    }

    /// <summary>Number of element transfers between stacks so far (for measuring the amortised cost).</summary>
    public long Moves()
    {
        return moves;
    }

    /// <summary>For tests: the helper stack must be empty between operations.</summary>
    public bool HelperIsEmpty()
    {
        return helper.Count == 0;
    }

    /// <summary>Left to right (for inspection and tests).</summary>
    public List<T> ToList()
    {
        List<T> result = new List<T>(left);
        result.Reverse();
        result.AddRange(right);
        return result;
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static int PollFirst(LinkedList<int> deque)
    {
        int first = deque.First!.Value;
        deque.RemoveFirst();
        return first;
    }

    private static int PollLast(LinkedList<int> deque)
    {
        int last = deque.Last!.Value;
        deque.RemoveLast();
        return last;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Quack<int> quack = new Quack<int>();
        for (int value = 1; value <= 4; value++)
        {
            quack.Push(value);                          // list is now 4 3 2 1 (left to right)
        }
        bool ok = quack.ToList().SequenceEqual(new[] { 4, 3, 2, 1 }) && quack.Pop() == 4 && quack.Pull() == 1
                && quack.ToList().SequenceEqual(new[] { 3, 2 });
        Check(1, ok, "push 1..4 gives 4 3 2 1; pop returns 4, pull removes 1, leaving 3 2 | Got: " + Fmt(quack.ToList()));

        quack = new Quack<int>();
        ok = quack.Size() == 0;
        try
        {
            quack.Pop();
            ok = false;
        }
        catch (NoSuchElementException)
        {
            // expected
        }
        try
        {
            quack.Pull();
            ok = false;
        }
        catch (NoSuchElementException)
        {
            // expected
        }
        Check(2, ok, "pop and pull on an empty quack throw NoSuchElementException");

        quack = new Quack<int>();
        for (int value = 1; value <= 7; value++)
        {
            quack.Push(value);
        }
        List<int> pulled = new List<int>();
        for (int pullIndex = 0; pullIndex < 7; pullIndex++)
        {
            pulled.Add(quack.Pull());
        }
        Check(3, pulled.SequenceEqual(new[] { 1, 2, 3, 4, 5, 6, 7 }) && quack.Size() == 0,
                "pulling everything returns the oldest first (queue behaviour) | Got: " + Fmt(pulled));

        quack = new Quack<int>();
        for (int value = 1; value <= 7; value++)
        {
            quack.Push(value);
        }
        List<int> popped = new List<int>();
        for (int popIndex = 0; popIndex < 7; popIndex++)
        {
            popped.Add(quack.Pop());
        }
        Check(4, popped.SequenceEqual(new[] { 7, 6, 5, 4, 3, 2, 1 }),
                "popping everything returns the newest first (stack behaviour) | Got: " + Fmt(popped));

        int testNumber = 4;
        int[][] configs =
        {
            new[] { 167, 1, 1, 1 }, new[] { 168, 3, 1, 1 }, new[] { 169, 1, 3, 1 }, new[] { 170, 1, 1, 3 },
        };
        foreach (int[] config in configs)
        {
            testNumber++;
            JavaRandom rng = new JavaRandom(config[0]);
            int total = config[1] + config[2] + config[3];
            Quack<int> subject = new Quack<int>();
            LinkedList<int> oracle = new LinkedList<int>();
            string? bad = null;
            for (int step = 0; step < 5000; step++)
            {
                int roll = rng.NextInt(total);
                int action = roll < config[1] ? 0 : roll < config[1] + config[2] ? 1 : 2;   // push, pop, pull
                if (action == 0)
                {
                    subject.Push(step);
                    oracle.AddFirst(step);
                }
                else if (oracle.Count == 0)
                {
                    continue;
                }
                else if (action == 1)
                {
                    if (subject.Pop() != PollFirst(oracle))
                    {
                        bad = "pop mismatch at step " + step;
                        break;
                    }
                }
                else
                {
                    if (subject.Pull() != PollLast(oracle))
                    {
                        bad = "pull mismatch at step " + step;
                        break;
                    }
                }
                if (!subject.HelperIsEmpty() || !subject.ToList().SequenceEqual(oracle))
                {
                    bad = "state mismatch or helper not empty at step " + step;
                    break;
                }
            }
            string badText = bad ?? "";
            Check(testNumber, bad == null, $"5000 seeded random operations (weights push/pop/pull = {config[1]}, "
                    + $"{config[2]}, {config[3]}) match a deque (LinkedList); the helper stack is empty after "
                    + $"every operation | {badText}");
        }

        testNumber++;
        Quack<int> measured = new Quack<int>();
        long operations = 0;
        for (int value = 0; value < 20_000; value++)
        {
            measured.Push(value);
            operations++;
        }
        for (int pairIndex = 0; pairIndex < 10_000; pairIndex++)
        {
            measured.Pull();
            measured.Pop();
            operations += 2;
        }
        Check(testNumber, measured.Moves() <= 4 * operations, "alternating pull and pop after 20000 pushes: "
                + measured.Moves() + " element moves over " + operations + " operations (amortised under 4 per operation)");

        testNumber++;
        measured = new Quack<int>();
        operations = 0;
        for (int value = 0; value < 1000; value++)
        {
            measured.Push(value);
            operations++;
        }
        for (int pullPushIndex = 0; pullPushIndex < 200_000; pullPushIndex++)             // a pull then a push, over and over, from a full queue-like state
        {
            measured.Pull();
            measured.Push(0);
            operations += 2;
        }
        for (int quadIndex = 0; quadIndex < 200_000; quadIndex++)             // then a pop and a pull alternating on the same quack
        {
            measured.Pop();
            measured.Pull();
            measured.Push(0);
            measured.Push(0);
            operations += 4;
        }
        Check(testNumber, measured.Moves() <= 4 * operations, "repeated worst-case patterns stay amortised O(1): "
                + measured.Moves() + " moves over " + operations + " operations");

        // Extra Java case: null items are ordinary items.
        testNumber++;
        Quack<string?> withNulls = new Quack<string?>();
        withNulls.Push(null);
        withNulls.Push("x");
        withNulls.Push(null);
        ok = withNulls.Size() == 3 && withNulls.Pull() == null && "x".Equals(withNulls.Pull()) && withNulls.Pop() == null
                && withNulls.Size() == 0;
        Check(testNumber, ok, "null items are stored and returned like any other item");

        return failures > 0 ? 1 : 0;
    }
}
