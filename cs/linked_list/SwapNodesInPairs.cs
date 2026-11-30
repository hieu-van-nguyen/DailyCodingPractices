/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, swap every two nodes and return
 * its head.
 *
 * For example, given 1 -> 2 -> 3 -> 4, return 2 -> 1 -> 4 -> 3
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_SwapNodesInPairs;

public static class SwapNodesInPairs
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

    /// <summary>
    /// Relinks nodes rather than swapping values. A dummy node in front of the head gives the first pair a
    /// predecessor. For each pair (first, second) after prev: point prev at second, first at the node
    /// after the pair, and second at first, then advance prev to first (now the tail of the swapped pair). A
    /// trailing unpaired node is left as is.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static ListNode? SwapPairs(ListNode? head)
    {
        ListNode dummy = new ListNode(0, head);
        ListNode prev = dummy;

        while (prev.Next != null && prev.Next.Next != null)
        {
            ListNode first = prev.Next;
            ListNode second = first.Next!;
            first.Next = second.Next;
            second.Next = first;
            prev.Next = second;
            prev = first;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] {1, 2, 3, 4}, new int[] {1, 2, 3}, new int[] {1}, new int[0], new int[] {1, 2},
            new int[] {1, 2, 3, 4, 5, 6, 7},
        };
        int[][] expecteds =
        {
            new int[] {2, 1, 4, 3}, new int[] {2, 1, 3}, new int[] {1}, new int[0], new int[] {2, 1},
            new int[] {2, 1, 4, 3, 6, 5, 7},
        };   // {1,2,3}: odd length, last node stays
        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            List<int> result = SwapNodesInPairs.ToList(SwapNodesInPairs.SwapPairs(SwapNodesInPairs.FromList(inputs[i])));
            Check(number, result.SequenceEqual(expecteds[i]),
                $"{Fmt(inputs[i])} | Expected: {Fmt(expecteds[i])}, Got: {Fmt(result)}");
        }

        // Nodes must be relinked, not have their values swapped: the original node objects keep their values and
        // just change position.
        number++;
        SwapNodesInPairs.ListNode nodes = SwapNodesInPairs.FromList(new int[] {1, 2, 3, 4})!;
        SwapNodesInPairs.ListNode first = nodes;
        SwapNodesInPairs.ListNode second = nodes.Next!;
        SwapNodesInPairs.ListNode? newHead = SwapNodesInPairs.SwapPairs(nodes);
        Check(number, newHead == second && second.Next == first && first.Val == 1 && second.Val == 2,
            "node objects are relinked, values untouched");

        return failures > 0 ? 1 : 0;
    }
}
