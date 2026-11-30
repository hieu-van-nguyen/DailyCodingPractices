/*
 * This problem was asked by Google.
 *
 * Determine whether a doubly linked list is a palindrome. What if it's
 * singly linked?
 *
 * For example, 1 -> 4 -> 3 -> 4 -> 1 returns True while 1 -> 4 returns
 * False
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_PalindromeLinkedList;

public static class PalindromeLinkedList
{
    public sealed class DNode
    {
        public int Val;
        public DNode? Prev;
        public DNode? Next;

        public DNode(int val)
        {
            Val = val;
        }
    }

    public sealed class SNode
    {
        public int Val;
        public SNode? Next;

        public SNode(int val) : this(val, null)
        {
        }

        public SNode(int val, SNode? next)
        {
            Val = val;
            Next = next;
        }
    }

    /// <summary>
    /// Walk to the tail, then move one pointer inward from each end, comparing values. Stop when the pointers
    /// meet (odd length) or when the front pointer's next is the back pointer (even length).
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static bool IsPalindromeDoubly(DNode? head)
    {
        if (head == null)
        {
            return true;
        }

        DNode tail = head;
        while (tail.Next != null)
        {
            tail = tail.Next;
        }

        DNode lo = head;
        DNode hi = tail;
        while (lo != hi)
        {
            if (lo.Val != hi.Val)
            {
                return false;
            }
            if (lo.Next == hi)
            {
                break;
            }
            lo = lo.Next!;
            hi = hi.Prev!;
        }
        return true;
    }

    private static SNode? Reverse(SNode? head)
    {
        SNode? prev = null;
        while (head != null)
        {
            SNode? next = head.Next;
            head.Next = prev;
            prev = head;
            head = next;
        }
        return prev;
    }

    /// <summary>
    /// No backward pointers, so find the middle with slow/fast pointers, reverse the second half in place,
    /// compare it against the first half, then reverse it back so the caller's list is left exactly as found.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static bool IsPalindromeSingly(SNode? head)
    {
        if (head == null)
        {
            return true;
        }

        SNode? slow = head;
        SNode? fast = head;
        while (fast != null && fast.Next != null)
        {
            slow = slow!.Next;
            fast = fast.Next.Next;
        }

        // Odd length: `fast` stops on the last node and `slow` on the middle, which is skipped. Even length:
        // `fast` is null and `slow` is the first node of the second half.
        SNode? secondStart = fast != null ? slow!.Next : slow;
        SNode? reversedHead = Reverse(secondStart);

        SNode? first = head;
        SNode? second = reversedHead;
        bool result = true;
        while (second != null)
        {
            if (first!.Val != second.Val)
            {
                result = false;
                break;
            }
            first = first.Next;
            second = second.Next;
        }

        Reverse(reversedHead);   // restore the second half
        return result;
    }

    public static SNode? BuildSingly(params int[] values)
    {
        SNode? head = null;
        for (int i = values.Length - 1; i >= 0; i--)
        {
            head = new SNode(values[i], head);
        }
        return head;
    }

    public static DNode? BuildDoubly(params int[] values)
    {
        DNode? head = null;
        DNode? tail = null;
        foreach (int v in values)
        {
            DNode node = new DNode(v);
            node.Prev = tail;
            if (tail == null)
            {
                head = node;
            }
            else
            {
                tail.Next = node;
            }
            tail = node;
        }
        return head;
    }

    public static List<int> SinglyToList(SNode? head)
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

    internal static string Bool(bool b)
    {
        return b ? "true" : "false";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] valueSets = { new int[] { 1, 4, 3, 4, 1 }, new int[] { 1, 4 }, new int[0], new int[] { 7 }, new int[] { 1, 2, 2, 1 }, new int[] { 1, 2, 3, 1 } };
        bool[] expecteds = { true, false, true, true, true, false };

        int number = 0;
        for (int i = 0; i < valueSets.Length; i++)
        {
            int[] values = valueSets[i];
            number++;
            bool doubly = PalindromeLinkedList.IsPalindromeDoubly(PalindromeLinkedList.BuildDoubly(values));
            Check(number, doubly == expecteds[i], "doubly " + Fmt(values) + " | Expected: "
                    + Bool(expecteds[i]) + ", Got: " + Bool(doubly));
            number++;
            bool singly = PalindromeLinkedList.IsPalindromeSingly(PalindromeLinkedList.BuildSingly(values));
            Check(number, singly == expecteds[i], "singly " + Fmt(values) + " | Expected: "
                    + Bool(expecteds[i]) + ", Got: " + Bool(singly));
        }

        // The singly-linked check temporarily reverses half the list; the caller's list must come back intact
        // for both outcomes.
        int[][] restoreSets = { new int[] { 1, 2, 3, 2, 1 }, new int[] { 1, 2, 3, 4 } };
        foreach (int[] restoreValues in restoreSets)
        {
            number++;
            PalindromeLinkedList.SNode? head = PalindromeLinkedList.BuildSingly(restoreValues);
            PalindromeLinkedList.IsPalindromeSingly(head);
            List<int> restored = PalindromeLinkedList.SinglyToList(head);
            List<int> expected = PalindromeLinkedList.SinglyToList(PalindromeLinkedList.BuildSingly(restoreValues));
            Check(number, restored.SequenceEqual(expected), "singly list restored after check | Expected: " + Fmt(expected)
                    + ", Got: " + Fmt(restored));
        }

        return failures > 0 ? 1 : 0;
    }
}
