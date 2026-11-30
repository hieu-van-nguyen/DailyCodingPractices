/*
 * This problem was asked by Google.
 *
 * An XOR linked list is a more memory efficient doubly linked list. Instead
 * of each node holding next and prev fields, it holds a field named both,
 * which is an XOR of the next node and the previous node. Implement an XOR
 * linked list; it has an add(element) which adds the element to the end, and
 * a get(index) which returns the node at index.
 *
 * If using a language that has no pointers (such as Java), you can assume
 * you have access to getPointer and dereferencePointer functions that
 * convert between nodes and memory addresses.
 *
 * C# (without unsafe code) has no real pointers/addresses either, so
 * getPointer/dereferencePointer are simulated here with an integer "address"
 * table that holds a strong reference to each node. This avoids using an
 * identity hash code (which is not guaranteed unique/dereferenceable and
 * would let nodes be garbage collected once only referenced via XOR'd
 * integers).
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_linked_list_XorLinkedList;

/// <summary>A list node: the value plus the XOR of the previous and next node addresses.</summary>
public sealed class Node<T>
{
    public readonly T Val;
    public int Both;   // XOR of prev address and next address

    public Node(T val)
    {
        this.Val = val;
        this.Both = 0;
    }
}

public class XorLinkedList<T>
{
    private readonly List<Node<T>?> table = new List<Node<T>?>();                 // simulated memory: address -> Node
    private readonly Dictionary<Node<T>, int> reverse = new Dictionary<Node<T>, int>(); // node -> address (Node does not override Equals, so identity)
    private int nextAddr = 1;                                                     // address 0 is reserved for "null"
    private int headAddr = 0;
    private int tailAddr = 0;

    public XorLinkedList()
    {
        table.Add(null);   // slot 0 is the null address
    }

    public int HeadAddr()
    {
        return headAddr;
    }

    public int TailAddr()
    {
        return tailAddr;
    }

    /// <summary>
    /// Registers a node (once) and returns its simulated address (0 = null). Calling this again on the same node
    /// object returns the same address, matching the real pointer semantics the prompt implies.
    /// </summary>
    public int GetPointer(Node<T>? node)
    {
        if (node == null)
        {
            return 0;
        }
        if (reverse.TryGetValue(node, out int existing))
        {
            return existing;
        }
        int addr = nextAddr++;
        table.Add(node);   // index == addr
        reverse[node] = addr;
        return addr;
    }

    /// <summary>Returns the node stored at a simulated address (null if 0 or unknown).</summary>
    public Node<T>? DereferencePointer(int addr)
    {
        if (addr <= 0 || addr >= table.Count)
        {
            return null;
        }
        return table[addr];
    }

    /// <summary>
    /// Appends element to the end of the list.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1) per call (amortized over the list, O(n) total)
    /// </summary>
    public void Add(T element)
    {
        Node<T> newNode = new Node<T>(element);
        int newAddr = GetPointer(newNode);

        if (headAddr == 0)
        {
            headAddr = newAddr;
            tailAddr = newAddr;
            newNode.Both = 0;
            return;
        }

        Node<T> tailNode = DereferencePointer(tailAddr)!;
        // tailNode currently has next = 0, so XOR-ing in newAddr flips its next from 0 -> newAddr while leaving
        // its prev untouched.
        tailNode.Both ^= newAddr;
        // newNode's prev is the old tail, its next is 0 (it's now last).
        newNode.Both = tailAddr;
        tailAddr = newAddr;
    }

    /// <summary>
    /// Returns the value at index by walking from head, recovering each "next" address as both XOR prev. Throws
    /// ArgumentOutOfRangeException for a negative or too-large index.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public T Get(int index)
    {
        if (index < 0)
        {
            throw new ArgumentOutOfRangeException("index", "index out of range");
        }

        int prev = 0;
        int cur = headAddr;
        for (int i = 0; i < index; i++)
        {
            if (cur == 0)
            {
                throw new ArgumentOutOfRangeException("index", "index out of range");
            }
            Node<T> node = DereferencePointer(cur)!;
            int nxt = node.Both ^ prev;
            prev = cur;
            cur = nxt;
        }

        if (cur == 0)
        {
            throw new ArgumentOutOfRangeException("index", "index out of range");
        }

        return DereferencePointer(cur)!.Val;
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

        // Test 1: basic add + get in order
        XorLinkedList<string> lst = new XorLinkedList<string>();
        foreach (string element in new string[] {"a", "b", "c", "d"})
        {
            lst.Add(element);
        }
        List<string> result = new List<string>();
        for (int i = 0; i < 4; i++)
        {
            result.Add(lst.Get(i));
        }
        Check(1, result.SequenceEqual(new List<string> {"a", "b", "c", "d"}), "basic add + get in order | Got: " + Fmt(result));

        // Test 2: single element
        XorLinkedList<int> single = new XorLinkedList<int>();
        single.Add(42);
        Check(2, single.Get(0) == 42, "single element");

        // Test 3: out-of-range index raises
        bool raised;
        try
        {
            single.Get(5);
            raised = false;
        }
        catch (ArgumentOutOfRangeException)
        {
            raised = true;
        }
        Check(3, raised, "out-of-range index raises ArgumentOutOfRangeException");

        // Test 4: larger list, spot-check a few indices
        XorLinkedList<int> big = new XorLinkedList<int>();
        for (int n = 0; n < 20; n++)
        {
            big.Add(n);
        }
        Check(4, big.Get(0) == 0 && big.Get(10) == 10 && big.Get(19) == 19, "larger list, spot-check indices 0, 10, 19");

        // Extra Java-side checks (the Python suite has only the four above).
        bool negativeRaises;
        bool emptyRaises;
        try
        {
            big.Get(-1);
            negativeRaises = false;
        }
        catch (ArgumentOutOfRangeException)
        {
            negativeRaises = true;
        }
        try
        {
            new XorLinkedList<int>().Get(0);
            emptyRaises = false;
        }
        catch (ArgumentOutOfRangeException)
        {
            emptyRaises = true;
        }
        Check(5, negativeRaises && emptyRaises && big.Get(19) == 19, "negative index and any index on an empty list raise");

        XorLinkedList<string> pointers = new XorLinkedList<string>();
        Node<string> loose = new Node<string>("x");
        int first = pointers.GetPointer(loose);
        bool stable = first != 0 && pointers.GetPointer(loose) == first && pointers.DereferencePointer(first) == loose
            && pointers.GetPointer(null) == 0 && pointers.DereferencePointer(0) == null
            && pointers.DereferencePointer(99) == null;
        Check(6, stable, "getPointer is stable per node, 0 means null, and dereferencePointer round-trips");

        XorLinkedList<int> thousand = new XorLinkedList<int>();
        for (int n = 0; n < 1000; n++)
        {
            thousand.Add(n * 3);
        }
        bool all = true;
        for (int n = 0; n < 1000; n++)
        {
            all &= thousand.Get(n) == n * 3;
        }
        XorLinkedList<string?> withNull = new XorLinkedList<string?>();
        withNull.Add(null);
        withNull.Add("after");
        Check(7, all && withNull.Get(0) == null && "after" == withNull.Get(1),
            "1000 elements read back in order; null elements are allowed");

        return failures > 0 ? 1 : 0;
    }
}
