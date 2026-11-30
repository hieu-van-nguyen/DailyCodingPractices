/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, reverse it in-place.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_ReverseLinkedList;

public static class ReverseLinkedList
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
    /// Walk the list once, at each step redirecting the current node's next pointer back to the previous
    /// node instead of forward, using three rolling pointers (prev, current, next) so the forward link isn't lost
    /// before it's followed. Returns the new head (the old tail), or null for an empty list.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static ListNode? ReverseList(ListNode? head)
    {
        ListNode? prev = null;
        ListNode? current = head;

        while (current != null)
        {
            ListNode? nextNode = current.Next;
            current.Next = prev;
            prev = current;
            current = nextNode;
        }

        return prev;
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

    public static ListNode? FromList(int[] values)
    {
        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;
        foreach (int v in values)
        {
            tail.Next = new ListNode(v);
            tail = tail.Next;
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

        int[][] inputs = { new int[] { 1, 2, 3, 4, 5 }, new int[] { 1 }, new int[0], new int[] { 1, 2 } };
        int[][] expecteds = { new int[] { 5, 4, 3, 2, 1 }, new int[] { 1 }, new int[0], new int[] { 2, 1 } };
        for (int i = 0; i < inputs.Length; i++)
        {
            ReverseLinkedList.ListNode? reversedHead = ReverseLinkedList.ReverseList(ReverseLinkedList.FromList(inputs[i]));
            List<int> result = ReverseLinkedList.ToList(reversedHead);
            List<int> expected = new List<int>();
            foreach (int v in expecteds[i])
            {
                expected.Add(v);
            }
            Check(i + 1, result.SequenceEqual(expected), "Input: " + Fmt(inputs[i]) + " | Expected: " + Fmt(expected)
                    + ", Got: " + Fmt(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
