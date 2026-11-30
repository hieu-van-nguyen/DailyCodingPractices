/*
 * This problem was asked by Microsoft.
 *
 * Let's represent an integer in a linked list format by having each node
 * represent a digit in the number. The nodes make up the number in
 * reversed order.
 *
 * For example, the following linked list:
 *
 * 1 -> 2 -> 3 -> 4 -> 5
 *
 * is the number 54321.
 *
 * Given two linked lists in this format, return their sum in the same
 * linked list format.
 *
 * For example, given
 *
 * 9 -> 9
 * 5 -> 2
 *
 * return 124 (99 + 25) as:
 *
 * 4 -> 2 -> 1
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_AddTwoNumbersReversed;

public static class AddTwoNumbersReversed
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

    /// <summary>
    /// Because the least significant digit comes first, the lists can be added exactly like grade-school
    /// addition: walk both lists together, add the two digits plus the carry, emit the low digit, and carry the
    /// rest. Keep going while either list has digits left or a carry remains, so a final carry becomes a
    /// new most-significant node. A list that runs out early just contributes 0. Inputs are not modified; the
    /// result is built from fresh nodes.
    ///
    /// Time Complexity: O(max(n, m))
    /// Space Complexity: O(max(n, m)) for the result
    /// </summary>
    public static ListNode? AddTwoNumbers(ListNode? a, ListNode? b)
    {
        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;
        int carry = 0;

        while (a != null || b != null || carry != 0)
        {
            int total = carry;
            if (a != null)
            {
                total += a.Val;
                a = a.Next;
            }
            if (b != null)
            {
                total += b.Val;
                b = b.Next;
            }
            carry = total / 10;
            int digit = total % 10;
            ListNode created = new ListNode(digit);
            tail.Next = created;
            tail = created;
        }

        return dummy.Next;
    }

    public static ListNode? FromList(params int[] values)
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

    // Arrays.toString / List.toString: [1, 2, 3].
    private static string Fmt(IEnumerable<int> values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] listsA =
        {
            new int[] { 9, 9 }, new int[] { 1, 2, 3, 4, 5 }, new int[] { 5 }, new int[] { 9, 9, 9 },
            new int[] { 0 }, new int[] { }, new int[] { }
        };
        int[][] listsB =
        {
            new int[] { 5, 2 }, new int[] { 0 }, new int[] { 5 }, new int[] { 1 },
            new int[] { 0 }, new int[] { }, new int[] { 3, 4 }
        };
        int[][] expecteds =
        {
            new int[] { 4, 2, 1 },          // 99 + 25 = 124
            new int[] { 1, 2, 3, 4, 5 },    // 54321 + 0
            new int[] { 0, 1 },             // carry creates a new digit
            new int[] { 0, 0, 0, 1 },       // carry ripples past the shorter list
            new int[] { 0 },
            new int[] { },
            new int[] { 3, 4 },             // one empty list acts as 0
        };

        int number = 0;
        for (int idx = 0; idx < listsA.Length; idx++)
        {
            number++;
            List<int> result = AddTwoNumbersReversed.ToList(AddTwoNumbersReversed.AddTwoNumbers(
                    AddTwoNumbersReversed.FromList(listsA[idx]), AddTwoNumbersReversed.FromList(listsB[idx])));
            List<int> expected = AddTwoNumbersReversed.ToList(AddTwoNumbersReversed.FromList(expecteds[idx]));
            Check(number, result.SequenceEqual(expected), Fmt(listsA[idx]) + " + " + Fmt(listsB[idx])
                    + " | Expected: " + Fmt(expected) + ", Got: " + Fmt(result));
        }

        number++;
        AddTwoNumbersReversed.ListNode? nodeA = AddTwoNumbersReversed.FromList(9, 9);
        AddTwoNumbersReversed.ListNode? nodeB = AddTwoNumbersReversed.FromList(5, 2);
        AddTwoNumbersReversed.AddTwoNumbers(nodeA, nodeB);
        bool unmodified = AddTwoNumbersReversed.ToList(nodeA).SequenceEqual(new List<int> { 9, 9 })
                && AddTwoNumbersReversed.ToList(nodeB).SequenceEqual(new List<int> { 5, 2 });
        Check(number, unmodified, "input lists are not modified");

        return failures > 0 ? 1 : 0;
    }
}
