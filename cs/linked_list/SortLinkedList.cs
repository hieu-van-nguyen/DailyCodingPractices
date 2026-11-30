/*
 * This problem was asked by Google.
 *
 * Given a linked list, sort it in O(n log n) time and constant space.
 *
 * For example, the linked list 4 -> 1 -> -3 -> 99 should become
 * -3 -> 1 -> 4 -> 99
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_SortLinkedList;

public static class SortLinkedList
{
    /// <summary>Singly linked list node.</summary>
    public sealed class ListNode
    {
        public int Val;
        public ListNode? Next;

        public ListNode(int val) : this(val, null)
        {
        }

        public ListNode(int val, ListNode? next)
        {
            this.Val = val;
            this.Next = next;
        }
    }

    /// <summary>Cuts the list after size nodes and returns the head of the rest.</summary>
    private static ListNode? Split(ListNode? head, int size)
    {
        for (int i = 0; i < size - 1; i++)
        {
            if (head == null)
            {
                break;
            }
            head = head.Next;
        }
        if (head == null)
        {
            return null;
        }
        ListNode? rest = head.Next;
        head.Next = null;
        return rest;
    }

    /// <summary>Merges sorted lists a and b onto tail; returns the new tail.</summary>
    private static ListNode Merge(ListNode? a, ListNode? b, ListNode tail)
    {
        while (a != null && b != null)
        {
            if (a.Val <= b.Val)
            {        // <= keeps equal values in their original order
                tail.Next = a;
                a = a.Next;
            }
            else
            {
                tail.Next = b;
                b = b.Next;
            }
            tail = tail.Next!;
        }
        tail.Next = a != null ? a : b;
        while (tail.Next != null)
        {
            tail = tail.Next;
        }
        return tail;
    }

    /// <summary>
    /// Bottom-up merge sort. A recursive merge sort would use O(log n) stack space; instead, merge runs of
    /// length 1, then 2, then 4, ... in passes over the list, relinking nodes in place. That is O(n log n) time
    /// with genuinely O(1) extra space (a few pointers). The sort is stable, and nodes are relinked, not copied.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(1)
    /// </summary>
    public static ListNode? SortList(ListNode? head)
    {
        if (head == null || head.Next == null)
        {
            return head;
        }

        int length = 0;
        ListNode? node = head;
        while (node != null)
        {
            length++;
            node = node.Next;
        }

        ListNode dummy = new ListNode(0, head);
        for (int size = 1; size < length; size *= 2)
        {
            ListNode? current = dummy.Next;
            ListNode tail = dummy;
            while (current != null)
            {
                ListNode left = current;
                ListNode? right = Split(left, size);
                current = Split(right, size);
                tail = Merge(left, right, tail);
            }
        }
        return dummy.Next;
    }

    public static ListNode? FromList(int[] values)
    {
        ListNode? head = null;
        for (int i = values.Length - 1; i >= 0; i--)
        {
            head = new ListNode(values[i], head);
        }
        return head;
    }

    public static List<int> ToList(ListNode? head)
    {
        List<int> values = new List<int>();
        while (head != null)
        {
            values.Add(head.Val);
            head = head.Next;
        }
        return values;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
            while (true)
            {
                r = u % bound;
                if (unchecked(u - r + m) >= 0)
                {
                    break;
                }
                u = Next(31);
            }
        }
        return r;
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    private static string FmtNested(IEnumerable<List<int>> xss)
    {
        return "[" + string.Join(", ", xss.Select(x => Fmt(x))) + "]";
    }

    private static List<int> ListOf(params int[] values)
    {
        return new List<int>(values);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] {4, 1, -3, 99}, new int[0], new int[] {5}, new int[] {2, 1}, new int[] {1, 2, 3, 4, 5},
            new int[] {5, 4, 3, 2, 1}, new int[] {3, 3, 1, 1, 2},
            new int[] {7, 3, 9, 1, 8, 2, 6},   // not a power-of-two length
        };
        int[][] expecteds =
        {
            new int[] {-3, 1, 4, 99}, new int[0], new int[] {5}, new int[] {1, 2}, new int[] {1, 2, 3, 4, 5},
            new int[] {1, 2, 3, 4, 5}, new int[] {1, 1, 2, 3, 3}, new int[] {1, 2, 3, 6, 7, 8, 9},
        };
        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            List<int> result = SortLinkedList.ToList(SortLinkedList.SortList(SortLinkedList.FromList(inputs[i])));
            Check(number, result.SequenceEqual(expecteds[i]),
                $"{Fmt(inputs[i])} | Expected: {Fmt(expecteds[i])}, Got: {Fmt(result)}");
        }

        // Stable and relinking: equal values keep their original node order, and the same node objects come back.
        number++;
        SortLinkedList.ListNode a = new SortLinkedList.ListNode(1);
        SortLinkedList.ListNode b = new SortLinkedList.ListNode(0);
        SortLinkedList.ListNode c = new SortLinkedList.ListNode(1);
        a.Next = b;
        b.Next = c;
        SortLinkedList.ListNode? sortedHead = SortLinkedList.SortList(a);
        List<SortLinkedList.ListNode> nodes = new List<SortLinkedList.ListNode>();
        for (SortLinkedList.ListNode? node = sortedHead; node != null; node = node.Next)
        {
            nodes.Add(node);
        }
        bool ok = nodes.Count == 3 && nodes[0] == b && nodes[1] == a && nodes[2] == c;
        Check(number, ok, "stable, and relinks the original node objects");

        number++;
        JavaRandom rng = new JavaRandom(11);
        List<List<int>> mismatches = new List<List<int>>();
        for (int round = 0; round < 200; round++)
        {
            int[] values = new int[rng.NextInt(41)];
            for (int i = 0; i < values.Length; i++)
            {
                values[i] = rng.NextInt(41) - 20;
            }
            List<int> expected = ListOf(values);
            expected.Sort();
            if (!SortLinkedList.ToList(SortLinkedList.SortList(SortLinkedList.FromList(values))).SequenceEqual(expected))
            {
                mismatches.Add(ListOf(values));
            }
        }
        Check(number, mismatches.Count == 0, "200 seeded random lists match sorted() | Mismatches: "
            + FmtNested(mismatches.GetRange(0, Math.Min(2, mismatches.Count))));

        return failures > 0 ? 1 : 0;
    }
}
