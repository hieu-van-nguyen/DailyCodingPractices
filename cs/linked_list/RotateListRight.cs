/*
 * This problem was asked by Airbnb.
 *
 * Given a linked list and a positive integer k, rotate the list to the
 * right by k places.
 *
 * For example, given the linked list 7 -> 7 -> 3 -> 5 and k = 2, it should
 * become 3 -> 5 -> 7 -> 7.
 *
 * Given the linked list 1 -> 2 -> 3 -> 4 -> 5 and k = 3, it should become
 * 3 -> 4 -> 5 -> 1 -> 2
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_RotateListRight;

public static class RotateListRight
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
            Val = val;
            Next = next;
        }
    }

    /// <summary>
    /// One pass finds the length n and the tail. Rotating right by k is the same as rotating by k mod n, so tie
    /// the tail to the head to form a ring, walk n - (k mod n) nodes from the head to find the new tail, and cut
    /// the ring just after it; the node after the cut is the new head. Nodes are relinked, not copied.
    ///
    /// k = 0 (or any multiple of the length) returns the list unchanged; a non-positive k also returns the list
    /// unchanged, as in the Python version.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static ListNode? RotateRight(ListNode? head, long k)
    {
        if (head == null || head.Next == null || k <= 0)
        {
            return head;
        }

        int length = 1;
        ListNode tail = head;
        while (tail.Next != null)
        {
            tail = tail.Next;
            length++;
        }

        int steps = (int)(k % length);
        if (steps == 0)
        {
            return head;
        }

        tail.Next = head;                      // close into a ring
        ListNode newTail = head;
        for (int i = 0; i < length - steps - 1; i++)
        {
            newTail = newTail.Next!;
        }
        ListNode? newHead = newTail.Next;
        newTail.Next = null;                   // open the ring again
        return newHead;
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

    private static List<int> ListOf(params int[] values)
    {
        List<int> result = new List<int>();
        foreach (int v in values)
        {
            result.Add(v);
        }
        return result;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 7, 7, 3, 5 }, new int[] { 1, 2, 3, 4, 5 }, new int[] { 1, 2, 3 }, new int[] { 1, 2, 3 },
            new int[] { 1, 2, 3 }, new int[] { 1, 2, 3 }, new int[] { 1 }, new int[0], new int[] { 1, 2 },
        };
        int[] ks = { 2, 3, 0, 3, 4, 1, 5, 2, 7 };
        int[][] expecteds =
        {
            new int[] { 3, 5, 7, 7 }, new int[] { 3, 4, 5, 1, 2 }, new int[] { 1, 2, 3 }, new int[] { 1, 2, 3 },
            new int[] { 3, 1, 2 }, new int[] { 3, 1, 2 }, new int[] { 1 }, new int[0], new int[] { 2, 1 },
        };
        // 3 = a full turn, 4 = k larger than the length wraps
        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            List<int> result = RotateListRight.ToList(RotateListRight.RotateRight(RotateListRight.FromList(inputs[i]), ks[i]));
            Check(number, result.SequenceEqual(ListOf(expecteds[i])), Fmt(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + Fmt(ListOf(expecteds[i])) + ", Got: " + Fmt(result));
        }

        number++;
        RotateListRight.ListNode nodes = RotateListRight.FromList(new int[] { 1, 2, 3, 4 })!;
        RotateListRight.ListNode a = nodes;
        RotateListRight.ListNode c = nodes.Next!.Next!;
        RotateListRight.ListNode d = nodes.Next!.Next!.Next!;
        RotateListRight.ListNode? newHead = RotateListRight.RotateRight(nodes, 1);
        Check(number, newHead == d && d.Next == a && c.Next == null, "nodes are relinked (not copied) and the ring is reopened");

        return failures > 0 ? 1 : 0;
    }
}
