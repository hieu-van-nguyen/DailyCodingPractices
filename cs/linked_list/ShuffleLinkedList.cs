/*
 * This problem was asked by Apple.
 *
 * Given a linked list, uniformly shuffle the nodes. What if we want to
 * prioritize space over time?
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_ShuffleLinkedList;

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

public static class ShuffleLinkedList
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

    /// <summary>
    /// Time first: copy the node references into an array, run a Fisher-Yates shuffle (for i from the end, swap
    /// with a uniformly random index 0..i), and relink the nodes in the new order. Every one of the n! orders is
    /// equally likely. The nodes themselves are reused, not copied.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n) for the array of nodes
    /// </summary>
    public static ListNode? ShuffleFast(ListNode? head, JavaRandom rng)
    {
        List<ListNode> nodes = new List<ListNode>();
        while (head != null)
        {
            nodes.Add(head);
            head = head.Next;
        }
        for (int i = nodes.Count - 1; i > 0; i--)
        {
            int j = rng.NextInt(i + 1);
            ListNode tmp = nodes[i];
            nodes[i] = nodes[j];
            nodes[j] = tmp;
        }
        for (int i = 0; i + 1 < nodes.Count; i++)
        {
            nodes[i].Next = nodes[i + 1];
        }
        if (nodes.Count > 0)
        {
            nodes[nodes.Count - 1].Next = null;
        }
        return nodes.Count == 0 ? null : nodes[0];
    }

    private static int Length(ListNode? head)
    {
        int count = 0;
        while (head != null)
        {
            count++;
            head = head.Next;
        }
        return count;
    }

    /// <summary>Cuts the list after count nodes (count at least 1); returns the head of the remainder.</summary>
    private static ListNode? Split(ListNode head, int count)
    {
        for (int i = 0; i < count - 1; i++)
        {
            head = head.Next!;
        }
        ListNode? rest = head.Next;
        head.Next = null;
        return rest;
    }

    /// <summary>
    /// Interleaves two lists uniformly at random: take the next node from a with probability (nodes left
    /// in a) / (nodes left in both). Each of the C(lengthA + lengthB, lengthA) ways to interleave is then equally
    /// likely.
    /// </summary>
    private static ListNode? RandomMerge(ListNode? a, ListNode? b, int lengthA, int lengthB, JavaRandom rng)
    {
        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;
        while (lengthA > 0 && lengthB > 0)
        {
            if (rng.NextInt(lengthA + lengthB) < lengthA)
            {
                tail.Next = a;
                a = a!.Next;
                lengthA--;
            }
            else
            {
                tail.Next = b;
                b = b!.Next;
                lengthB--;
            }
            tail = tail.Next!;
        }
        tail.Next = lengthA > 0 ? a : b;
        return dummy.Next;
    }

    private static ListNode? ShuffleSized(ListNode? head, int length, JavaRandom rng)
    {
        if (length < 2)
        {
            return head;
        }
        int half = length / 2;
        ListNode? rest = Split(head!, half);
        ListNode? left = ShuffleSized(head, half, rng);
        ListNode? right = ShuffleSized(rest, length - half, rng);
        return RandomMerge(left, right, half, length - half, rng);
    }

    /// <summary>
    /// Space first: no array. Shuffle like a merge sort, a "random riffle": split the list in half, shuffle each
    /// half recursively, then merge the two halves by choosing the next node from the left half with probability
    /// leftRemaining / (leftRemaining + rightRemaining). This is uniform: by induction each half is a uniformly
    /// random order of its own nodes, the merge is a uniformly random interleaving, and every final order arises
    /// from exactly one (split, orders, interleaving) combination, so all n! orders have equal probability.
    ///
    /// Only a handful of pointers and the O(log n) recursion stack are used (the nodes are relinked in place),
    /// at the price of O(n log n) time.
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(log n) for the recursion
    /// </summary>
    public static ListNode? ShuffleLowSpace(ListNode? head, JavaRandom rng)
    {
        return ShuffleSized(head, Length(head), rng);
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

    internal static long Factorial(int n)
    {
        long result = 1;
        for (int i = 2; i <= n; i++)
        {
            result *= i;
        }
        return result;
    }

    internal static void Permute(List<int> current, bool[] used, int n, HashSet<List<int>> output)
    {
        if (current.Count == n)
        {
            output.Add(new List<int>(current));
            return;
        }
        for (int i = 0; i < n; i++)
        {
            if (!used[i])
            {
                used[i] = true;
                current.Add(i);
                Permute(current, used, n, output);
                current.RemoveAt(current.Count - 1);
                used[i] = false;
            }
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] names = { "fast", "low-space" };
        Func<ShuffleLinkedList.ListNode?, JavaRandom, ShuffleLinkedList.ListNode?>[] shuffles =
        {
            ShuffleLinkedList.ShuffleFast, ShuffleLinkedList.ShuffleLowSpace,
        };

        for (int s = 0; s < 2; s++)
        {
            JavaRandom rng = new JavaRandom(144);
            int[] values = new int[10];
            for (int i = 0; i < 10; i++)
            {
                values[i] = i;
            }
            ShuffleLinkedList.ListNode? head = ShuffleLinkedList.FromList(values);
            HashSet<ShuffleLinkedList.ListNode> nodes = new HashSet<ShuffleLinkedList.ListNode>(ReferenceEqualityComparer.Instance);
            for (ShuffleLinkedList.ListNode? walker = head; walker != null; walker = walker.Next)
            {
                nodes.Add(walker);
            }
            ShuffleLinkedList.ListNode? result = shuffles[s](head, rng);
            HashSet<ShuffleLinkedList.ListNode> shuffledNodes = new HashSet<ShuffleLinkedList.ListNode>(ReferenceEqualityComparer.Instance);
            ShuffleLinkedList.ListNode? last = null;
            int count = 0;
            for (ShuffleLinkedList.ListNode? walker = result; walker != null; walker = walker.Next)
            {
                shuffledNodes.Add(walker);
                last = walker;
                count++;
            }
            List<int> sorted = ShuffleLinkedList.ToList(result);
            sorted.Sort();
            List<int> expectedSorted = new List<int>();
            foreach (int v in values)
            {
                expectedSorted.Add(v);
            }
            bool ok = sorted.SequenceEqual(expectedSorted) && count == 10 && shuffledNodes.SetEquals(nodes)
                    && last != null && last.Next == null;
            Check(s + 1, ok, names[s] + ": the same ten nodes come back, each exactly once, ending with null | Got: "
                    + Fmt(ShuffleLinkedList.ToList(result)));
        }

        int number = 2;
        for (int s = 0; s < 2; s++)
        {
            number++;
            bool ok = shuffles[s](null, new JavaRandom(1)) == null
                    && ShuffleLinkedList.ToList(shuffles[s](ShuffleLinkedList.FromList(new int[] { 7 }), new JavaRandom(1))).SequenceEqual(new int[] { 7 });
            Check(number, ok, names[s] + ": empty and single-node lists");
        }

        for (int s = 0; s < 2; s++)
        {
            for (int n = 3; n <= 5; n++)
            {
                number++;
                JavaRandom rng = new JavaRandom(145 + n);
                int[] baseValues = new int[n];
                for (int i = 0; i < n; i++)
                {
                    baseValues[i] = i;
                }
                long factorialN = Factorial(n);
                long trials = 3000 * factorialN;
                Dictionary<List<int>, int> counts = new Dictionary<List<int>, int>(new ListComparer<int>());
                for (long t = 0; t < trials; t++)
                {
                    List<int> key = ShuffleLinkedList.ToList(shuffles[s](ShuffleLinkedList.FromList(baseValues), rng));
                    counts[key] = counts.GetValueOrDefault(key, 0) + 1;
                }
                double expected = (double)trials / factorialN;
                double worst = 0;
                foreach (int c in counts.Values)
                {
                    worst = Math.Max(worst, Math.Abs(c - expected) / expected);
                }
                HashSet<List<int>> permutations = new HashSet<List<int>>(new ListComparer<int>());
                Permute(new List<int>(), new bool[n], n, permutations);
                bool ok = counts.Count == factorialN && permutations.SetEquals(counts.Keys) && worst < 0.12;
                Check(number, ok, names[s] + ": n = " + n + ", all " + factorialN + " orders occur, each within 12% of "
                        + (long)expected + " of " + trials + " shuffles (worst deviation "
                        + (worst * 100).ToString("F1", CultureInfo.InvariantCulture) + "%)");
            }
        }

        number++;
        int[] bigValues = new int[100_000];
        for (int i = 0; i < bigValues.Length; i++)
        {
            bigValues[i] = i;
        }
        ShuffleLinkedList.ListNode? bigResult = ShuffleLinkedList.ShuffleLowSpace(ShuffleLinkedList.FromList(bigValues), new JavaRandom(1));
        List<int> bigSorted = ShuffleLinkedList.ToList(bigResult);
        bigSorted.Sort();
        bool bigOk = bigSorted.Count == bigValues.Length;
        for (int i = 0; bigOk && i < bigValues.Length; i++)
        {
            bigOk = bigSorted[i] == i;
        }
        Check(number, bigOk, "the low-space shuffle handles 100000 nodes (recursion depth only about 17)");

        return failures > 0 ? 1 : 0;
    }
}
