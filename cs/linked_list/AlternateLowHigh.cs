/*
 * This problem was asked by Fitbit.
 *
 * Given a linked list, rearrange the node values such that they appear in
 * alternating low -> high -> low -> high ... form. For example, given
 * 1 -> 2 -> 3 -> 4 -> 5, you should return 1 -> 3 -> 2 -> 5 -> 4
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_AlternateLowHigh;

/// <summary>
/// Java's java.util.Random 48-bit LCG, so seeds reproduce Java's streams exactly.
/// </summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Addend = 0xBL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ Multiplier) & Mask;
    }

    public int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + Addend) & Mask;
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

public static class AlternateLowHigh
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
    /// One pass, swapping values locally. Walk the list with the position i of each node: nodes at even positions
    /// must be at most their successor, nodes at odd positions at least their successor. When a pair is the wrong
    /// way round, swap the two values. A swap never breaks the pair before it: if position i is odd and was at
    /// most its successor but we swap them, the new value at i is the larger one, still at least the node before
    /// it (that node, at an even position, was at most the old value, and the new value is larger still). Only
    /// the node values move, so the nodes themselves stay linked as they were, and the same list (head) is
    /// returned.
    ///
    /// For 1 -> 2 -> 3 -> 4 -> 5 this gives exactly the prompt's 1 -> 3 -> 2 -> 5 -> 4. Equal values are
    /// allowed (non-strict).
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    ///
    /// (Named Compute because a C# member cannot share its enclosing class's name.)
    /// </summary>
    public static ListNode? Compute(ListNode? head)
    {
        ListNode? node = head;
        int position = 0;
        while (node != null && node.Next != null)
        {
            bool outOfOrder = position % 2 == 0 ? node.Val > node.Next.Val : node.Val < node.Next.Val;
            if (outOfOrder)
            {
                int tmp = node.Val;
                node.Val = node.Next.Val;
                node.Next.Val = tmp;
            }
            node = node.Next;
            position++;
        }
        return head;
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

    public static bool IsAlternating(List<int> values)
    {
        for (int i = 0; i + 1 < values.Count; i++)
        {
            int a = values[i];
            int b = values[i + 1];
            if (i % 2 == 0 ? a > b : a < b)
            {
                return false;
            }
        }
        return true;
    }

    internal static List<int> Sorted(List<int> values)
    {
        List<int> copy = new List<int>(values);
        copy.Sort();
        return copy;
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

    // List.toString: [1, 2, 3].
    private static string Fmt(IEnumerable<int> values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        AlternateLowHigh.ListNode? head = AlternateLowHigh.FromList(1, 2, 3, 4, 5);
        List<int> result = AlternateLowHigh.ToList(AlternateLowHigh.Compute(head));
        Check(1, result.SequenceEqual(new List<int> { 1, 3, 2, 5, 4 }), "prompt example | Expected: [1, 3, 2, 5, 4], Got: " + Fmt(result));

        head = AlternateLowHigh.FromList();
        Check(2, AlternateLowHigh.Compute(head) == null, "empty list");
        Check(3, AlternateLowHigh.ToList(AlternateLowHigh.Compute(AlternateLowHigh.FromList(7))).SequenceEqual(new List<int> { 7 }), "single node");

        result = AlternateLowHigh.ToList(AlternateLowHigh.Compute(AlternateLowHigh.FromList(5, 4, 3, 2, 1)));
        Check(4, AlternateLowHigh.IsAlternating(result) && AlternateLowHigh.Sorted(result).SequenceEqual(new List<int> { 1, 2, 3, 4, 5 }), "descending input | Got: " + Fmt(result));

        result = AlternateLowHigh.ToList(AlternateLowHigh.Compute(AlternateLowHigh.FromList(2, 2, 2, 2)));
        Check(5, result.SequenceEqual(new List<int> { 2, 2, 2, 2 }), "equal values are fine | Got: " + Fmt(result));

        head = AlternateLowHigh.FromList(3, 1, 2);
        AlternateLowHigh.ListNode[] nodesBefore = { head!, head!.Next!, head.Next!.Next! };
        AlternateLowHigh.ListNode returned = AlternateLowHigh.Compute(head)!;
        AlternateLowHigh.ListNode[] nodesAfter = { returned, returned.Next!, returned.Next!.Next! };
        bool ok = returned == head && nodesBefore[0] == nodesAfter[0] && nodesBefore[1] == nodesAfter[1]
                && nodesBefore[2] == nodesAfter[2] && AlternateLowHigh.IsAlternating(AlternateLowHigh.ToList(returned));
        Check(6, ok, "only values move: same head and same node objects in the same order | Got: " + Fmt(AlternateLowHigh.ToList(returned)));

        JavaRandom rng = new JavaRandom(75);
        List<List<int>> bad = new List<List<int>>();
        for (int round = 0; round < 500; round++)
        {
            int[] values = new int[rng.NextInt(13)];
            for (int i = 0; i < values.Length; i++)
            {
                values[i] = rng.NextInt(10);
            }
            List<int> original = AlternateLowHigh.ToList(AlternateLowHigh.FromList(values));
            List<int> output = AlternateLowHigh.ToList(AlternateLowHigh.Compute(AlternateLowHigh.FromList(values)));
            if (!AlternateLowHigh.IsAlternating(output) || !AlternateLowHigh.Sorted(output).SequenceEqual(AlternateLowHigh.Sorted(original)))
            {
                bad.Add(original);
            }
        }
        string badText = "[" + string.Join(", ", bad.Take(2).Select(lst => Fmt(lst))) + "]";
        Check(7, bad.Count == 0, "500 seeded random lists end low-high-low-high with the same values | Bad: " + badText);

        return failures > 0 ? 1 : 0;
    }
}
