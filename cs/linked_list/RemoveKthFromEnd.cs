/*
 * This problem was asked by Google.
 *
 * Given a singly linked list and an integer k, remove the kth last element
 * from the list. k is guaranteed to be smaller than the length of the list.
 *
 * The list is very long, so making more than one pass is prohibitively
 * expensive.
 *
 * Do this in constant space and in one pass.
 *
 * This problem was asked by Amazon.
 *
 * Given a linked list and an integer k, remove the k-th node from the end of the list and return the head of the list.
 *
 * k is guaranteed to be smaller than the length of the list.
 *
 * Do this in one pass.
 *
 * (The second prompt guarantees k is smaller than the length, so the head is never removed there, but Compute (the removeKthFromEnd algorithm) also handles k equal to the length.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_RemoveKthFromEnd;

/// <summary>Exact port of java.util.Random (48-bit LCG), only the parts needed here.</summary>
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
}

public static class RemoveKthFromEnd
{
    public sealed class Node
    {
        public int Val;
        public Node? Next;

        public Node(int val) : this(val, null)
        {
        }

        public Node(int val, Node? next)
        {
            Val = val;
            Next = next;
        }
    }

    /// <summary>
    /// Two pointers separated by a k-node gap: advance fast k steps ahead first, then move fast
    /// and slow together until fast falls off the end. slow then sits just before the node
    /// to remove. A dummy node in front of head lets this handle removing the head itself (k equal to the
    /// list length) without a special case. Precondition (as in the prompts): 1 &lt;= k &lt;= length; otherwise
    /// a NullReferenceException results, like the AttributeError in the Python version.
    ///
    /// Time Complexity: O(n), single pass
    /// Space Complexity: O(1)
    /// (Java name removeKthFromEnd is Compute here: a member may not share its enclosing type's name.)
    /// </summary>
    public static Node? Compute(Node? head, int k)
    {
        Node dummy = new Node(0, head);
        Node? fast = dummy;

        for (int i = 0; i < k; i++)
        {
            fast = fast!.Next;
        }

        Node? slow = dummy;
        while (fast!.Next != null)
        {
            fast = fast.Next;
            slow = slow!.Next;
        }

        slow!.Next = slow.Next!.Next;
        return dummy.Next;
    }

    public static List<int> ToList(Node? head)
    {
        List<int> values = new List<int>();
        while (head != null)
        {
            values.Add(head.Val);
            head = head.Next;
        }
        return values;
    }

    public static Node? FromList(params int[] values)
    {
        Node dummy = new Node(0);
        Node current = dummy;
        foreach (int v in values)
        {
            current.Next = new Node(v);
            current = current.Next;
        }
        return dummy.Next;
    }

    /// <summary>Independent oracle: copy the values to a list, delete the element k from the end, and rebuild.</summary>
    public static Node? RemoveKthFromEndByListing(Node? head, int k)
    {
        List<int> values = ToList(head);
        values.RemoveAt(values.Count - k);
        Node dummy = new Node(0);
        Node current = dummy;
        foreach (int v in values)
        {
            current.Next = new Node(v);
            current = current.Next;
        }
        return dummy.Next;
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

    internal static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 1, 2, 3, 4, 5 }, new int[] { 1, 2, 3, 4, 5 }, new int[] { 1, 2, 3, 4, 5 }, new int[] { 1 },
            new int[] { 1, 2 },
        };
        int[] ks = { 2, 1, 5, 1, 2 };
        int[][] expecteds =
        {
            new int[] { 1, 2, 3, 5 },   // remove 4 (2nd from end)
            new int[] { 1, 2, 3, 4 },   // remove tail
            new int[] { 2, 3, 4, 5 },   // remove head
            new int[0],                 // remove the only node
            new int[] { 2 },            // remove head of a 2-node list
        };

        for (int i = 0; i < inputs.Length; i++)
        {
            RemoveKthFromEnd.Node? loopHead = RemoveKthFromEnd.FromList(inputs[i]);
            RemoveKthFromEnd.Node? resultHead = RemoveKthFromEnd.Compute(loopHead, ks[i]);
            List<int> result = RemoveKthFromEnd.ToList(resultHead);
            List<int> expected = RemoveKthFromEnd.ToList(RemoveKthFromEnd.FromList(expecteds[i]));
            Check(i + 1, result.SequenceEqual(expected), "Input: " + Fmt(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + Fmt(expected) + ", Got: " + Fmt(result));
        }

        // --- second prompt: return the head after removing the k-th node from the end ---
        RemoveKthFromEnd.Node? head = RemoveKthFromEnd.FromList(1, 2, 3, 4, 5);
        RemoveKthFromEnd.Node? newHead = RemoveKthFromEnd.Compute(head, 3);
        Check(6, RemoveKthFromEnd.ToList(newHead).SequenceEqual(new int[] { 1, 2, 4, 5 }) && ReferenceEquals(newHead, head),
                "second prompt: the head of the list is returned (the same node when it is not the one removed) | Got: "
                        + Fmt(RemoveKthFromEnd.ToList(newHead)));

        JavaRandom rng = new JavaRandom(398);
        List<string> bad = new List<string>();
        for (int round = 0; round < 1000; round++)
        {
            int[] values = new int[2 + rng.NextInt(11)];
            for (int i = 0; i < values.Length; i++)
            {
                values[i] = rng.NextInt(10);
            }
            int k = 1 + rng.NextInt(values.Length - 1);   // smaller than the length, as the second prompt guarantees
            if (!RemoveKthFromEnd.ToList(RemoveKthFromEnd.Compute(RemoveKthFromEnd.FromList(values), k))
                    .SequenceEqual(RemoveKthFromEnd.ToList(RemoveKthFromEnd.RemoveKthFromEndByListing(RemoveKthFromEnd.FromList(values), k))))
            {
                bad.Add(Fmt(values) + ", k=" + k);
            }
        }
        Check(7, bad.Count == 0, "1000 seeded random lists and k values match deleting from a list | Bad: "
                + Fmt(bad.Take(Math.Min(1, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
