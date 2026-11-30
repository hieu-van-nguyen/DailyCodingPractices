/*
 * This problem was asked by Amazon.
 *
 * Given a linked list, remove all consecutive nodes that sum to zero. Print
 * out the remaining nodes.
 *
 * For example, suppose you are given the input 3 -> 4 -> -7 -> 5 -> -6 -> 6.
 * In this case, you should first remove 3 -> 4 -> -7, then -6 -> 6, leaving
 * only 5
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

namespace Dcp_linked_list_RemoveZeroSumSublists;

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

/// <summary>Structural equality for lists (Java List.equals/hashCode semantics).</summary>
public sealed class ListComparer<T> : IEqualityComparer<List<T>>
{
    public bool Equals(List<T>? x, List<T>? y)
    {
        if (ReferenceEquals(x, y))
        {
            return true;
        }
        if (x == null || y == null)
        {
            return false;
        }
        return x.SequenceEqual(y);
    }

    public int GetHashCode(List<T> obj)
    {
        int h = 17;
        foreach (T item in obj)
        {
            h = unchecked(h * 31 + (item == null ? 0 : item.GetHashCode()));
        }
        return h;
    }
}

public static class RemoveZeroSumSublists
{
    /// <summary>Singly linked list node.</summary>
    public sealed class ListNode
    {
        public long Val;
        public ListNode? Next;

        public ListNode(long val) : this(val, null)
        {
        }

        public ListNode(long val, ListNode? next)
        {
            Val = val;
            Next = next;
        }
    }

    public static ListNode? FromList(long[] values)
    {
        ListNode? head = null;
        for (int i = values.Length - 1; i >= 0; i--)
        {
            head = new ListNode(values[i], head);
        }
        return head;
    }

    public static List<long> ToList(ListNode? head)
    {
        List<long> values = new List<long>();
        while (head != null)
        {
            values.Add(head.Val);
            head = head.Next;
        }
        return values;
    }

    /// <summary>
    /// Prefix sums. If two positions of the list have the same running sum, the nodes between them add up to
    /// zero and can be dropped. A dummy node in front stands for "sum 0 before the first element".
    /// Pass 1: walk the list and remember, for each running sum, the LAST node at which it occurs (later
    /// occurrences overwrite earlier ones).
    /// Pass 2: walk again; at each node, with running sum s, link it straight to the node AFTER the last node
    /// whose sum was s, which skips everything between.
    /// Taking the LAST occurrence removes the longest zero-sum stretch at once, which also swallows stretches that
    /// only appear after other removals (3, 4, -7, 5, -6, 6 ends as just 5 in one sweep). Nodes that remain are
    /// the original node objects, in their original order.
    ///
    /// The result contains no run of consecutive nodes that sums to zero. (When several different removal
    /// orders are possible, the one chosen here is the leftmost-longest.) Running sums use long and are
    /// exact as long as the total of absolute values fits in a long.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// (Java name removeZeroSumSublists is Compute here: a member may not share its enclosing type's name.)
    /// </summary>
    public static ListNode? Compute(ListNode? head)
    {
        ListNode dummy = new ListNode(0, head);
        Dictionary<long, ListNode> lastWithSum = new Dictionary<long, ListNode>();
        long running = 0;
        ListNode? node = dummy;
        while (node != null)
        {
            running += node.Val;
            lastWithSum[running] = node;
            node = node.Next;
        }

        running = 0;
        node = dummy;
        while (node != null)
        {
            running += node.Val;
            node.Next = lastWithSum[running].Next;
            node = node.Next;
        }
        return dummy.Next;
    }

    /// <summary>Text form of the remaining nodes: 'a -> b -> c', or '(empty)' if nothing is left.</summary>
    public static string RemainingText(ListNode? head)
    {
        List<long> values = ToList(head);
        if (values.Count == 0)
        {
            return "(empty)";
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < values.Count; i++)
        {
            if (i > 0)
            {
                sb.Append(" -> ");
            }
            sb.Append(values[i]);
        }
        return sb.ToString();
    }

    /// <summary>Prints the remaining nodes as 'a -> b -> c', or '(empty)' if nothing is left.</summary>
    public static void PrintRemaining(ListNode? head)
    {
        Console.WriteLine(RemainingText(head));
    }

    public static bool HasZeroSumRun(List<long> values)
    {
        for (int i = 0; i < values.Count; i++)
        {
            long sum = 0;
            for (int j = i; j < values.Count; j++)
            {
                sum += values[j];
                if (sum == 0)
                {
                    return true;
                }
            }
        }
        return false;
    }

    /// <summary>
    /// Independent oracle: every list that can be reached by repeatedly deleting some consecutive run that sums to
    /// zero, until no such run remains. (Different deletion orders can end in different lists.)
    /// </summary>
    public static HashSet<List<long>> ReachableResults(long[] values)
    {
        HashSet<List<long>> seen = new HashSet<List<long>>(new ListComparer<long>());
        HashSet<List<long>> finals = new HashSet<List<long>>(new ListComparer<long>());
        Stack<List<long>> stack = new Stack<List<long>>();
        List<long> start = new List<long>();
        foreach (long v in values)
        {
            start.Add(v);
        }
        stack.Push(start);
        while (stack.Count > 0)
        {
            List<long> current = stack.Pop();
            if (!seen.Add(current))
            {
                continue;
            }
            bool anyMove = false;
            for (int i = 0; i < current.Count; i++)
            {
                long sum = 0;
                for (int j = i; j < current.Count; j++)
                {
                    sum += current[j];
                    if (sum == 0)
                    {
                        anyMove = true;
                        List<long> next = new List<long>(current.GetRange(0, i));
                        next.AddRange(current.GetRange(j + 1, current.Count - (j + 1)));
                        stack.Push(next);
                    }
                }
            }
            if (!anyMove)
            {
                finals.Add(current);
            }
        }
        return finals;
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

    internal static string FmtNested(IEnumerable<List<long>> xs)
    {
        return "[" + string.Join(", ", xs.Select(x => Fmt(x))) + "]";
    }

    private static List<long> ListOf(params long[] values)
    {
        List<long> result = new List<long>();
        foreach (long v in values)
        {
            result.Add(v);
        }
        return result;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<long> first = RemoveZeroSumSublists.ToList(RemoveZeroSumSublists.Compute(RemoveZeroSumSublists.FromList(new long[] { 3, 4, -7, 5, -6, 6 })));
        Check(1, first.SequenceEqual(ListOf(5)), "prompt example | Expected: [5], Got: " + Fmt(first));

        long[][] inputs =
        {
            new long[0], new long[] { 0 }, new long[] { 1 }, new long[] { 1, -1 }, new long[] { 1, 2, 3 },
            new long[] { 1, 2, -3, 3, 1 }, new long[] { 1, 2, 3, -3, 4 }, new long[] { 1, 2, 3, -3, -2 },
            new long[] { 0, 0, 0 }, new long[] { 5, -5, 7, -7, 9 },
        };
        long[][] expecteds =
        {
            new long[0], new long[0], new long[] { 1 }, new long[0], new long[] { 1, 2, 3 }, new long[] { 3, 1 },
            new long[] { 1, 2, 4 }, new long[] { 1 }, new long[0], new long[] { 9 },
        };
        int number = 1;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            List<long> result = RemoveZeroSumSublists.ToList(RemoveZeroSumSublists.Compute(RemoveZeroSumSublists.FromList(inputs[i])));
            bool ok = result.SequenceEqual(ListOf(expecteds[i])) && RemoveZeroSumSublists.ReachableResults(inputs[i]).Contains(result);
            Check(number, ok, Fmt(inputs[i]) + " | Expected: " + Fmt(expecteds[i]) + ", Got: "
                    + Fmt(result));
        }

        number++;
        TextWriter original = Console.Out;
        StringWriter buffer = new StringWriter();
        Console.SetOut(buffer);
        try
        {
            RemoveZeroSumSublists.PrintRemaining(RemoveZeroSumSublists.Compute(RemoveZeroSumSublists.FromList(new long[] { 3, 4, -7, 5, -6, 6, 2 })));
            RemoveZeroSumSublists.PrintRemaining(RemoveZeroSumSublists.Compute(RemoveZeroSumSublists.FromList(new long[] { 1, -1 })));
        }
        finally
        {
            Console.SetOut(original);
        }
        string printed = buffer.ToString().Replace("\r\n", "\n");
        Check(number, printed == "5 -> 2\n(empty)\n", "the remaining nodes are printed with arrows | Got: \""
                + printed.Replace("\n", "\\n") + "\"");

        number++;
        RemoveZeroSumSublists.ListNode? head = RemoveZeroSumSublists.FromList(new long[] { 1, 2, -3, 4, 5 });
        List<RemoveZeroSumSublists.ListNode> nodes = new List<RemoveZeroSumSublists.ListNode>();
        for (RemoveZeroSumSublists.ListNode? walker = head; walker != null; walker = walker.Next)
        {
            nodes.Add(walker);
        }
        RemoveZeroSumSublists.ListNode? kept = RemoveZeroSumSublists.Compute(head);
        List<RemoveZeroSumSublists.ListNode> keptNodes = new List<RemoveZeroSumSublists.ListNode>();
        for (; kept != null; kept = kept.Next)
        {
            keptNodes.Add(kept);
        }
        Check(number, keptNodes.Count == 2 && ReferenceEquals(keptNodes[0], nodes[3]) && ReferenceEquals(keptNodes[1], nodes[4]),
                "the surviving nodes are the original node objects, in order");

        number++;
        JavaRandom rng = new JavaRandom(120);
        List<List<long>> bad = new List<List<long>>();
        int shrunk = 0;
        for (int round = 0; round < 1500; round++)
        {
            long[] values = new long[rng.NextInt(10)];
            for (int i = 0; i < values.Length; i++)
            {
                values[i] = rng.NextInt(7) - 3;
            }
            List<long> result = RemoveZeroSumSublists.ToList(RemoveZeroSumSublists.Compute(RemoveZeroSumSublists.FromList(values)));
            if (result.Count < values.Length)
            {
                shrunk++;
            }
            if (RemoveZeroSumSublists.HasZeroSumRun(result) || !RemoveZeroSumSublists.ReachableResults(values).Contains(result))
            {
                bad.Add(ListOf(values));
            }
        }
        Check(number, bad.Count == 0 && shrunk > 300, "1500 seeded random lists: no zero-sum run remains, and the result "
                + "is one a sequence of removals can reach (" + shrunk + " lists shrank) | Bad: "
                + FmtNested(bad.Take(Math.Min(2, bad.Count))));

        number++;
        long[] bigValues = new long[100_001];
        for (int i = 0; i < 50_000; i++)
        {
            bigValues[i] = 1;
            bigValues[50_000 + i] = -1;
        }
        bigValues[100_000] = 7;
        Check(number, RemoveZeroSumSublists.ToList(RemoveZeroSumSublists.Compute(RemoveZeroSumSublists.FromList(bigValues))).SequenceEqual(ListOf(7)),
                "100001 nodes handled without recursion");

        return failures > 0 ? 1 : 0;
    }
}
