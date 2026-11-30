/*
 * This problem was asked by LinkedIn.
 *
 * Given a linked list of numbers and a pivot k, partition the linked list
 * so that all nodes less than k come before nodes greater than or equal to
 * k.
 *
 * For example, given the linked list 5 -> 1 -> 8 -> 0 -> 3 and k = 3, the
 * solution could be 1 -> 0 -> 5 -> 8 -> 3
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_PartitionList;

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

public static class PartitionList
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
    /// Build two chains while walking the list once: nodes with val &lt; k go onto before, the rest onto
    /// after, each appended at its tail, then the two chains are joined. Appending in order makes the
    /// partition stable: nodes keep their original relative order inside each group, which gives exactly the
    /// prompt's 1 -> 0 -> 5 -> 8 -> 3. Nodes are relinked, not copied, and the tail of after is cut so no
    /// cycle is left behind.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static ListNode? Partition(ListNode? head, int k)
    {
        ListNode beforeHead = new ListNode(0);   // dummy heads
        ListNode afterHead = new ListNode(0);
        ListNode before = beforeHead;
        ListNode after = afterHead;

        ListNode? node = head;
        while (node != null)
        {
            if (node.Val < k)
            {
                before.Next = node;
                before = node;
            }
            else
            {
                after.Next = node;
                after = node;
            }
            node = node.Next;
        }

        after.Next = null;
        before.Next = afterHead.Next;
        return beforeHead.Next;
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

    public static List<ListNode> Nodes(ListNode? head)
    {
        List<ListNode> list = new List<ListNode>();
        while (head != null)
        {
            list.Add(head);
            head = head.Next;
        }
        return list;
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
            new int[] { 5, 1, 8, 0, 3 },
            new int[0],
            new int[] { 1, 2, 3 },              // everything is smaller
            new int[] { 4, 5, 6 },              // nothing is smaller
            new int[] { 3, 3, 3 },              // equal to the pivot goes after
            new int[] { 3, 1, 2 },
            new int[] { 1 },
            new int[] { 9, 1, 9, 1, 5, 0 },     // stable within each group
        };
        int[] ks = { 3, 3, 10, 1, 3, 3, 1, 5 };
        int[][] expecteds =
        {
            new int[] { 1, 0, 5, 8, 3 }, new int[0], new int[] { 1, 2, 3 }, new int[] { 4, 5, 6 }, new int[] { 3, 3, 3 },
            new int[] { 1, 2, 3 }, new int[] { 1 }, new int[] { 1, 1, 0, 9, 9, 5 },
        };

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            List<int> result = PartitionList.ToList(PartitionList.Partition(PartitionList.FromList(inputs[i]), ks[i]));
            List<int> expected = PartitionList.ToList(PartitionList.FromList(expecteds[i]));
            Check(number, result.SequenceEqual(expected), Fmt(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + Fmt(expected) + ", Got: " + Fmt(result));
        }

        number++;
        PartitionList.ListNode? head = PartitionList.FromList(5, 1, 8, 0, 3);
        HashSet<PartitionList.ListNode> originals = new HashSet<PartitionList.ListNode>(ReferenceEqualityComparer.Instance);
        originals.UnionWith(PartitionList.Nodes(head));
        List<PartitionList.ListNode> resultNodes = PartitionList.Nodes(PartitionList.Partition(head, 3));
        HashSet<PartitionList.ListNode> resultSet = new HashSet<PartitionList.ListNode>(ReferenceEqualityComparer.Instance);
        resultSet.UnionWith(resultNodes);
        bool ok = resultSet.SetEquals(originals) && resultNodes.Count == 5;
        Check(number, ok, "the same node objects are relinked, none lost or duplicated");

        number++;
        JavaRandom rng = new JavaRandom(34);
        List<string> bad = new List<string>();
        for (int round = 0; round < 300; round++)
        {
            int[] values = new int[rng.NextInt(11)];
            for (int i = 0; i < values.Length; i++)
            {
                values[i] = rng.NextInt(10);
            }
            int k = rng.NextInt(11);
            List<int> expected = new List<int>();   // stable oracle
            foreach (int v in values)
            {
                if (v < k)
                {
                    expected.Add(v);
                }
            }
            foreach (int v in values)
            {
                if (v >= k)
                {
                    expected.Add(v);
                }
            }
            if (!PartitionList.ToList(PartitionList.Partition(PartitionList.FromList(values), k)).SequenceEqual(expected))
            {
                bad.Add(Fmt(values) + ", k=" + k);
            }
        }
        Check(number, bad.Count == 0, "300 seeded random lists match the stable-partition oracle | Bad: "
                + Fmt(bad.Take(Math.Min(2, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
