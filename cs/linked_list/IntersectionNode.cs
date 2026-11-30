/*
 * This problem was asked by Google.
 *
 * Given two singly linked lists that intersect at some point, find the
 * intersecting node. The lists are non-cyclical.
 *
 * For example, given A = 3 -> 7 -> 8 -> 10 and B = 99 -> 1 -> 8 -> 10, return
 * the node with value 8.
 *
 * In this example, assume nodes with the same value are the exact same node
 * objects.
 *
 * Do this in O(M + N) time (where M and N are the lengths of the lists) and
 * constant space.
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_linked_list_IntersectionNode;

public static class IntersectionNode
{
    public sealed class Node<T>
    {
        public T Val;
        public Node<T>? Next;

        public Node(T val) : this(val, null)
        {
        }

        public Node(T val, Node<T>? next)
        {
            Val = val;
            Next = next;
        }
    }

    /// <summary>
    /// Length-difference walk: measure both lists' lengths, advance the pointer on the longer list by the
    /// difference so both pointers are the same distance from the end, then step both forward together -- they
    /// must meet at the intersection node (or both hit null if there is none). Avoids the O(M+N) extra space a
    /// visited-set approach would use. Returns the shared node (compared by reference), or null if the lists never
    /// converge.
    ///
    /// Time Complexity: O(M + N)
    /// Space Complexity: O(1)
    /// </summary>
    public static Node<T>? GetIntersectionNode<T>(Node<T>? headA, Node<T>? headB)
    {
        int lenA = Length(headA);
        int lenB = Length(headB);
        Node<T>? a = headA;
        Node<T>? b = headB;

        if (lenA > lenB)
        {
            for (int i = 0; i < lenA - lenB; i++)
            {
                a = a!.Next;
            }
        }
        else
        {
            for (int i = 0; i < lenB - lenA; i++)
            {
                b = b!.Next;
            }
        }

        while (!ReferenceEquals(a, b))
        {
            a = a!.Next;
            b = b!.Next;
        }

        return a;   // the shared node, or null if the lists never converge
    }

    private static int Length<T>(Node<T>? node)
    {
        int count = 0;
        while (node != null)
        {
            count++;
            node = node.Next;
        }
        return count;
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

    // Java string concatenation of a possibly-null value: null prints as "null".
    private static string ValText<T>(IntersectionNode.Node<T>? node)
    {
        return node == null ? "null" : Convert.ToString(node.Val, CultureInfo.InvariantCulture) ?? "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Shared tail: 8 -> 10
        IntersectionNode.Node<int> shared = new IntersectionNode.Node<int>(8, new IntersectionNode.Node<int>(10));
        IntersectionNode.Node<int> a = new IntersectionNode.Node<int>(3, new IntersectionNode.Node<int>(7, shared));
        IntersectionNode.Node<int> b = new IntersectionNode.Node<int>(99, new IntersectionNode.Node<int>(1, shared));

        IntersectionNode.Node<int>? result = IntersectionNode.GetIntersectionNode(a, b);
        Check(1, ReferenceEquals(result, shared), "Expected node with val 8, Got val " + ValText(result));

        // Same length lists, intersection near the head.
        IntersectionNode.Node<string> shared2 = new IntersectionNode.Node<string>("x");
        IntersectionNode.Node<string> a2 = new IntersectionNode.Node<string>("1", shared2);
        IntersectionNode.Node<string> b2 = new IntersectionNode.Node<string>("2", shared2);
        IntersectionNode.Node<string>? result2 = IntersectionNode.GetIntersectionNode(a2, b2);
        Check(2, ReferenceEquals(result2, shared2), "Expected shared2 node");

        // No intersection at all.
        IntersectionNode.Node<int> a3 = new IntersectionNode.Node<int>(1, new IntersectionNode.Node<int>(2));
        IntersectionNode.Node<int> b3 = new IntersectionNode.Node<int>(3, new IntersectionNode.Node<int>(4));
        IntersectionNode.Node<int>? result3 = IntersectionNode.GetIntersectionNode(a3, b3);
        Check(3, result3 == null, "Expected None (null), Got " + (result3 == null ? "null" : "node " + ValText(result3)));

        // One list empty.
        IntersectionNode.Node<int>? result4 = IntersectionNode.GetIntersectionNode<int>(null, new IntersectionNode.Node<int>(1));
        Check(4, result4 == null, "Expected None (null), Got " + (result4 == null ? "null" : "node " + ValText(result4)));

        // Identical single shared node with very different prefix lengths.
        IntersectionNode.Node<string> tail = new IntersectionNode.Node<string>("end");
        IntersectionNode.Node<string> longList = new IntersectionNode.Node<string>("1", new IntersectionNode.Node<string>("2",
                new IntersectionNode.Node<string>("3", new IntersectionNode.Node<string>("4", tail))));
        IntersectionNode.Node<string> shortList = new IntersectionNode.Node<string>("9", tail);
        IntersectionNode.Node<string>? result5 = IntersectionNode.GetIntersectionNode(longList, shortList);
        Check(5, ReferenceEquals(result5, tail), "Expected tail node");

        return failures > 0 ? 1 : 0;
    }
}
