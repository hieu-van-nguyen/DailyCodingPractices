/*
 * This problem was asked by Google.
 *
 * Given k sorted singly linked lists, write a function to merge all the
 * lists into one sorted singly linked list.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_MergeKSortedLists;

public static class MergeKSortedLists
{
    public sealed class ListNode
    {
        public int Val;
        public ListNode? Next;

        public ListNode(int val) : this(val, null)
        {
        }

        public ListNode(int val, ListNode? next)
        {
            Val = val;
            Next = next;
        }
    }

    /// <summary>Heap entry: (value, counter, node). The counter breaks ties between equal values deterministically.</summary>
    private sealed record Entry(int Value, int Counter, ListNode Node);

    /// <summary>
    /// Push the head of every list into a min-heap keyed by value, always popping the smallest and pushing its
    /// successor (if any) back in. Heap entries are (value, counter, node) triples -- the counter is a tiebreaker
    /// so that equal values are ordered deterministically (first pushed, first popped) instead of depending on
    /// the heap's arbitrary choice between equal keys; ListNode itself has no ordering. Existing nodes are
    /// relinked, not copied. (The heap priority is the tuple (Value, Counter), compared lexicographically.)
    ///
    /// Time Complexity: O(N log k), where N is the total number of nodes across all lists and k is the number
    /// of lists
    /// Space Complexity: O(k) for the heap
    /// </summary>
    public static ListNode? MergeKLists(ListNode?[] lists)
    {
        PriorityQueue<Entry, (int, int)> heap = new PriorityQueue<Entry, (int, int)>();
        int counter = 0;
        foreach (ListNode? head in lists)
        {
            if (head != null)
            {
                heap.Enqueue(new Entry(head.Val, counter, head), (head.Val, counter));
                counter++;
            }
        }

        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;

        while (heap.Count > 0)
        {
            Entry entry = heap.Dequeue();
            ListNode node = entry.Node;
            tail.Next = node;
            tail = node;
            ListNode? successor = node.Next;
            if (successor != null)
            {
                heap.Enqueue(new Entry(successor.Val, counter, successor), (successor.Val, counter));
                counter++;
            }
        }

        return dummy.Next;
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

    public static ListNode? FromList(params int[] values)
    {
        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;
        foreach (int v in values)
        {
            ListNode created = new ListNode(v);
            tail.Next = created;
            tail = created;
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

    // List.toString / Arrays.toString: [1, 2, 3].
    private static string Fmt(IEnumerable<int> values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    // Arrays.deepToString for int[][]: [[1, 2], [3]].
    private static string DeepFmt(int[][] rows)
    {
        return "[" + string.Join(", ", rows.Select(row => Fmt(row))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][][] listsValues =
        {
            new int[][] { new int[] { 1, 4, 5 }, new int[] { 1, 3, 4 }, new int[] { 2, 6 } },
            new int[][] { },
            new int[][] { new int[] { } },
            new int[][] { new int[] { 1, 2, 3 } },
            // Duplicate values spanning multiple lists -- the shape that needs the (value, counter, node)
            // tiebreaker in the heap entries.
            new int[][] { new int[] { 5, 5, 5 }, new int[] { 5, 5 }, new int[] { 5 } },
        };
        int[][] expecteds =
        {
            new int[] { 1, 1, 2, 3, 4, 4, 5, 6 },
            new int[] { },
            new int[] { },
            new int[] { 1, 2, 3 },
            new int[] { 5, 5, 5, 5, 5, 5 },
        };

        for (int idx = 0; idx < listsValues.Length; idx++)
        {
            MergeKSortedLists.ListNode?[] lists = new MergeKSortedLists.ListNode?[listsValues[idx].Length];
            for (int j = 0; j < lists.Length; j++)
            {
                lists[j] = MergeKSortedLists.FromList(listsValues[idx][j]);
            }
            List<int> result = MergeKSortedLists.ToList(MergeKSortedLists.MergeKLists(lists));
            List<int> expected = MergeKSortedLists.ToList(MergeKSortedLists.FromList(expecteds[idx]));
            Check(idx + 1, result.SequenceEqual(expected), "lists=" + DeepFmt(listsValues[idx]) + " | Expected: "
                    + Fmt(expected) + ", Got: " + Fmt(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
