/*
 * This question was asked by Snapchat.
 *
 * Given the head to a singly linked list, where each node also has a
 * "random" pointer that points to anywhere in the linked list, deep clone
 * the list
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_CloneRandomList;

public static class CloneRandomList
{
    public sealed class Node
    {
        public int Val;
        public Node? Next;
        public Node? Random;

        public Node(int val)
        {
            Val = val;
        }
    }

    /// <summary>
    /// Two passes with an identity map from each original node to its clone. Pass 1 creates a clone (value only)
    /// for every node. Pass 2 wires up each clone's Next and Random by translating the original's
    /// pointers through the map, so every pointer in the copy refers to a node inside the copy -- never back into
    /// the original list. null (end of list / no random target) maps to null (handled explicitly, since a
    /// C# Dictionary cannot hold a null key).
    ///
    /// The original list is not modified.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n) for the map
    /// </summary>
    public static Node? CloneList(Node? head)
    {
        if (head == null)
        {
            return null;
        }

        Dictionary<Node, Node> clones = new Dictionary<Node, Node>(ReferenceEqualityComparer.Instance);
        Node? node = head;
        while (node != null)
        {
            clones[node] = new Node(node.Val);
            node = node.Next;
        }

        node = head;
        while (node != null)
        {
            Node clone = clones[node];
            clone.Next = node.Next == null ? null : clones[node.Next];
            clone.Random = node.Random == null ? null : clones[node.Random];
            node = node.Next;
        }

        return clones[head];
    }

    /// <summary>Builds a list from values; randomIndices[i] is an index, or -1 for no random pointer (Python's None).</summary>
    public static Node? Build(int[] values, int[] randomIndices)
    {
        Node[] nodes = new Node[values.Length];
        for (int i = 0; i < values.Length; i++)
        {
            nodes[i] = new Node(values[i]);
        }
        for (int i = 0; i < nodes.Length; i++)
        {
            if (i + 1 < nodes.Length)
            {
                nodes[i].Next = nodes[i + 1];
            }
            if (randomIndices[i] >= 0)
            {
                nodes[i].Random = nodes[randomIndices[i]];
            }
        }
        return nodes.Length > 0 ? nodes[0] : null;
    }

    public static List<Node> Walk(Node? head)
    {
        List<Node> nodes = new List<Node>();
        while (head != null)
        {
            nodes.Add(head);
            head = head.Next;
        }
        return nodes;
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

    // List<Integer>.toString with nulls: [2, 0, 2, null].
    private static string Fmt(IEnumerable<int?> values)
    {
        return "[" + string.Join(", ", values.Select(v => v.HasValue ? v.Value.ToString(CultureInfo.InvariantCulture) : "null")) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        //  1 -> 2 -> 3 -> 4 with random: 1->3, 2->1, 3->3 (self), 4->None
        CloneRandomList.Node? original = CloneRandomList.Build(new int[] { 1, 2, 3, 4 }, new int[] { 2, 0, 2, -1 });
        List<CloneRandomList.Node> originalNodes = CloneRandomList.Walk(original);
        CloneRandomList.Node? clone = CloneRandomList.CloneList(original);
        List<CloneRandomList.Node> cloneNodes = CloneRandomList.Walk(clone);

        List<int> cloneValues = new List<int>();
        foreach (CloneRandomList.Node cloneNode in cloneNodes)
        {
            cloneValues.Add(cloneNode.Val);
        }
        Check(1, cloneValues.SequenceEqual(new List<int> { 1, 2, 3, 4 }), "values preserved in order");

        bool noShared = cloneNodes.Count == originalNodes.Count;
        for (int i = 0; i < cloneNodes.Count && i < originalNodes.Count; i++)
        {
            noShared &= !ReferenceEquals(cloneNodes[i], originalNodes[i]);
        }
        Check(2, noShared, "no clone node is an original node");

        Dictionary<CloneRandomList.Node, int> indexOfClone = new Dictionary<CloneRandomList.Node, int>(ReferenceEqualityComparer.Instance);
        for (int i = 0; i < cloneNodes.Count; i++)
        {
            indexOfClone[cloneNodes[i]] = i;
        }
        List<int?> randomTargets = new List<int?>();
        foreach (CloneRandomList.Node targetNode in cloneNodes)
        {
            if (targetNode.Random != null)
            {
                randomTargets.Add(indexOfClone[targetNode.Random]);
            }
            else
            {
                randomTargets.Add(null);
            }
        }
        List<int?> expectedTargets = new List<int?>();
        expectedTargets.Add(2);
        expectedTargets.Add(0);
        expectedTargets.Add(2);
        expectedTargets.Add(null);
        Check(3, randomTargets.SequenceEqual(expectedTargets), "random pointers point INTO the clone, same shape | Expected: "
                + Fmt(expectedTargets) + ", Got: " + Fmt(randomTargets));

        bool leaks = false;
        for (int i = 0; i < cloneNodes.Count; i++)
        {
            CloneRandomList.Node c = cloneNodes[i];
            if (c.Random != null && ReferenceEquals(c.Random, originalNodes[i].Random))
            {
                leaks = true;
            }
        }
        Check(4, !leaks, "no clone random pointer aliases an original node");

        List<int> originalValues = new List<int>();
        foreach (CloneRandomList.Node walked in CloneRandomList.Walk(original))
        {
            originalValues.Add(walked.Val);
        }
        bool originalIntact = originalValues.SequenceEqual(new List<int> { 1, 2, 3, 4 })
                && ReferenceEquals(originalNodes[0].Random, originalNodes[2]);
        Check(5, originalIntact, "original list is unchanged");

        Check(6, CloneRandomList.CloneList(null) == null, "empty list -> None (null)");

        CloneRandomList.Node? single = CloneRandomList.Build(new int[] { 7 }, new int[] { 0 });   // one node whose random points to itself
        CloneRandomList.Node? clonedSingle = CloneRandomList.CloneList(single);
        bool ok = !ReferenceEquals(clonedSingle, single) && ReferenceEquals(clonedSingle!.Random, clonedSingle);
        Check(7, ok, "single node with self-random maps to the clone itself");

        return failures > 0 ? 1 : 0;
    }
}
