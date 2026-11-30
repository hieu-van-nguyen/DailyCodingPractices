/*
 * This problem was asked by Amazon.
 *
 * Huffman coding is a method of encoding characters based on their
 * frequency. Each letter is assigned a variable-length binary string, such
 * as 0101 or 111110, where shorter lengths correspond to more common
 * letters. To accomplish this, a binary tree is built such that the path
 * from the root to any leaf uniquely maps to a character. When traversing
 * the path, descending to a left child corresponds to a 0 in the prefix,
 * while descending right corresponds to 1.
 *
 * Here is an example tree (note that only the leaf nodes have letters):
 *
 *         *
 *       /   \
 *     *       *
 *    / \     / \
 *   *   a   t   *
 *  /             \
 * c               s
 *
 * With this encoding, cats would be represented as 0000110111.
 *
 * Given a dictionary of character frequencies, build a Huffman tree, and use
 * it to determine a mapping between characters and their encoded binary
 * strings.
 */

#nullable enable
using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_heap_HuffmanCoding;

/// <summary>Thrown when a character has no code (stands in for java.util.NoSuchElementException).</summary>
public sealed class NoSuchElementException : Exception
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

/// <summary>Insertion-ordered map (stands in for java.util.LinkedHashMap; no removals needed).</summary>
public sealed class OrderedMap<K, V> : IEnumerable<KeyValuePair<K, V>> where K : notnull
{
    private readonly List<K> keyList = new List<K>();
    private readonly Dictionary<K, V> dict = new Dictionary<K, V>();

    public OrderedMap()
    {
    }

    public OrderedMap(OrderedMap<K, V> other)
    {
        foreach (KeyValuePair<K, V> e in other)
        {
            Put(e.Key, e.Value);
        }
    }

    public int Count
    {
        get { return keyList.Count; }
    }

    public IReadOnlyList<K> Keys
    {
        get { return keyList; }
    }

    public List<V> Values
    {
        get
        {
            List<V> result = new List<V>();
            foreach (K key in keyList)
            {
                result.Add(dict[key]);
            }
            return result;
        }
    }

    public void Put(K key, V value)
    {
        if (!dict.ContainsKey(key))
        {
            keyList.Add(key);
        }
        dict[key] = value;
    }

    public bool TryGetValue(K key, out V value)
    {
        if (dict.TryGetValue(key, out V? found))
        {
            value = found;
            return true;
        }
        value = default!;
        return false;
    }

    public V Get(K key)
    {
        return dict[key];
    }

    /// <summary>Java Map.equals: same size and the same key/value pairs, regardless of order.</summary>
    public bool MapEquals(OrderedMap<K, V> other)
    {
        if (Count != other.Count)
        {
            return false;
        }
        foreach (K key in keyList)
        {
            if (!other.TryGetValue(key, out V? otherValue) || !EqualityComparer<V>.Default.Equals(dict[key], otherValue))
            {
                return false;
            }
        }
        return true;
    }

    public IEnumerator<KeyValuePair<K, V>> GetEnumerator()
    {
        foreach (K key in keyList)
        {
            yield return new KeyValuePair<K, V>(key, dict[key]);
        }
    }

    IEnumerator IEnumerable.GetEnumerator()
    {
        return GetEnumerator();
    }

    /// <summary>Java style: {a=1, b=2}.</summary>
    public override string ToString()
    {
        StringBuilder sb = new StringBuilder("{");
        bool first = true;
        foreach (K key in keyList)
        {
            if (!first)
            {
                sb.Append(", ");
            }
            first = false;
            sb.Append(key).Append('=').Append(dict[key]);
        }
        return sb.Append('}').ToString();
    }
}

public static class HuffmanCoding
{
    /// <summary>Tree node; <c>Ch</c> is set on leaves only.</summary>
    public sealed class HuffmanNode
    {
        public readonly char? Ch;
        public readonly HuffmanNode? Left;
        public readonly HuffmanNode? Right;

        public HuffmanNode(char? ch, HuffmanNode? left, HuffmanNode? right)
        {
            this.Ch = ch;
            this.Left = left;
            this.Right = right;
        }

        public static HuffmanNode Leaf(char ch)
        {
            return new HuffmanNode(ch, null, null);
        }

        public static HuffmanNode Node(HuffmanNode? left, HuffmanNode? right)
        {
            return new HuffmanNode(null, left, right);
        }
    }

    private sealed record Entry(long Weight, int Order, HuffmanNode Tree);

    /// <summary>
    /// Greedy merging with a min-heap. Start with one leaf per character, weighted by its frequency. Repeatedly
    /// remove the two lightest trees and join them under a new internal node whose weight is their sum, until one
    /// tree remains. Rare characters therefore end up deep and common ones near the root, and the result minimises
    /// the total encoded length (sum of frequency x code length). The lighter tree becomes the left child (code
    /// bit 0). A running counter breaks ties between equal weights, so the output is deterministic and nodes are
    /// never compared.
    ///
    /// Returns the root, or null for an empty map. A single character gets a root that is itself the leaf.
    /// Frequencies must be positive (ArgumentException otherwise). Use an insertion-ordered map if the
    /// insertion order should decide ties (as in Python's dict).
    ///
    /// Time Complexity: O(n log n)
    /// Space Complexity: O(n)
    /// </summary>
    public static HuffmanNode? BuildHuffmanTree(OrderedMap<char, int> frequencies)
    {
        foreach (int freq in frequencies.Values)
        {
            if (freq <= 0)
            {
                throw new ArgumentException("frequencies must be positive");
            }
        }

        PriorityQueue<Entry, (long, int)> heap = new PriorityQueue<Entry, (long, int)>();
        int order = 0;
        foreach (KeyValuePair<char, int> e in frequencies)
        {
            Entry leafEntry = new Entry(e.Value, order, HuffmanNode.Leaf(e.Key));
            heap.Enqueue(leafEntry, (leafEntry.Weight, leafEntry.Order));
            order++;
        }
        while (heap.Count > 1)
        {
            Entry a = heap.Dequeue();
            Entry b = heap.Dequeue();
            Entry merged = new Entry(a.Weight + b.Weight, order++, HuffmanNode.Node(a.Tree, b.Tree));
            heap.Enqueue(merged, (merged.Weight, merged.Order));
        }
        return heap.Count == 0 ? null : heap.Dequeue().Tree;
    }

    /// <summary>
    /// Walks the tree: left is 0, right is 1, and the path to a leaf is its code. A tree that is only a single leaf
    /// has an empty path, but a code must have at least one bit, so that lone character gets "0". Works for any
    /// tree, including the prompt's (which is not an optimal one).
    ///
    /// Time Complexity: O(total code length)
    /// Space Complexity: O(total code length)
    /// </summary>
    public static OrderedMap<char, string> CodesFromTree(HuffmanNode? root)
    {
        OrderedMap<char, string> codes = new OrderedMap<char, string>();
        if (root == null)
        {
            return codes;
        }
        if (root.Ch.HasValue)
        {
            codes.Put(root.Ch.Value, "0");
            return codes;
        }

        Stack<(HuffmanNode Node, string Prefix)> stack = new Stack<(HuffmanNode Node, string Prefix)>();
        stack.Push((root, ""));
        while (stack.Count > 0)
        {
            (HuffmanNode node, string prefix) = stack.Pop();
            if (node.Ch.HasValue)
            {
                codes.Put(node.Ch.Value, prefix);
                continue;
            }
            if (node.Right != null)
            {
                stack.Push((node.Right, prefix + "1"));
            }
            if (node.Left != null)
            {
                stack.Push((node.Left, prefix + "0"));
            }
        }
        return codes;
    }

    /// <summary>The mapping the prompt asks for: character -> binary string.</summary>
    public static OrderedMap<char, string> HuffmanCodes(OrderedMap<char, int> frequencies)
    {
        return CodesFromTree(BuildHuffmanTree(frequencies));
    }

    /// <summary>Concatenates the code of every character; a character without a code throws NoSuchElementException.</summary>
    public static string Encode(string text, OrderedMap<char, string> codes)
    {
        StringBuilder bits = new StringBuilder();
        foreach (char c in text)
        {
            if (!codes.TryGetValue(c, out string? code))
            {
                throw new NoSuchElementException("no code for character '" + c + "'");
            }
            bits.Append(code);
        }
        return bits.ToString();
    }

    /// <summary>Reads the prefix-free bit string back into text; bits ending mid-code throw ArgumentException.</summary>
    public static string Decode(string bits, OrderedMap<char, string> codes)
    {
        Dictionary<string, char> reverse = new Dictionary<string, char>(StringComparer.Ordinal);
        foreach (KeyValuePair<char, string> e in codes)
        {
            reverse[e.Value] = e.Key;
        }
        StringBuilder text = new StringBuilder();
        StringBuilder current = new StringBuilder();
        foreach (char bit in bits)
        {
            current.Append(bit);
            if (reverse.TryGetValue(current.ToString(), out char c))
            {
                text.Append(c);
                current.Clear();
            }
        }
        if (current.Length > 0)
        {
            throw new ArgumentException("bits end in the middle of a code");
        }
        return text.ToString();
    }

    /// <summary>
    /// Independent oracle for the minimum total encoded length: with the classic fact that the cost equals the sum
    /// of every merged weight, found here by repeatedly merging the two smallest values of a plain sorted list (no
    /// tree, no heap).
    /// </summary>
    public static long OptimalCost(OrderedMap<char, int> frequencies)
    {
        List<long> weights = new List<long>();
        foreach (int f in frequencies.Values)
        {
            weights.Add((long)f);
        }
        weights.Sort();
        long cost = 0;
        while (weights.Count > 1)
        {
            long merged = weights[0] + weights[1];
            cost += merged;
            weights = new List<long>(weights.GetRange(2, weights.Count - 2));
            weights.Add(merged);
            weights.Sort();
        }
        return cost;
    }
}

/// <summary>Exact port of java.util.Random's 48-bit LCG.</summary>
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
        return unchecked((int)(seed >>> (48 - bits)));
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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
        }
        return r;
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

    private static bool PrefixFree(OrderedMap<char, string> codeMap)
    {
        List<string> values = codeMap.Values;
        for (int i = 0; i < values.Count; i++)
        {
            for (int j = 0; j < values.Count; j++)
            {
                if (i != j && values[j].StartsWith(values[i], StringComparison.Ordinal))
                {
                    return false;
                }
            }
        }
        return true;
    }

    private static long TotalCost(OrderedMap<char, int> freqs, OrderedMap<char, string> codes)
    {
        long cost = 0;
        foreach (KeyValuePair<char, string> e in codes)
        {
            cost += (long)freqs.Get(e.Key) * e.Value.Length;
        }
        return cost;
    }

    private static OrderedMap<char, int> FreqMap(params (char Ch, int Freq)[] pairs)
    {
        OrderedMap<char, int> map = new OrderedMap<char, int>();
        foreach ((char ch, int freq) in pairs)
        {
            map.Put(ch, freq);
        }
        return map;
    }

    private static List<int> SortedLengths(OrderedMap<char, string> codes)
    {
        List<int> lengths = new List<int>();
        foreach (string code in codes.Values)
        {
            lengths.Add(code.Length);
        }
        lengths.Sort();
        return lengths;
    }

    private static OrderedMap<char, string> CodeMap(params (char Ch, string Code)[] pairs)
    {
        OrderedMap<char, string> map = new OrderedMap<char, string>();
        foreach ((char ch, string code) in pairs)
        {
            map.Put(ch, code);
        }
        return map;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        HuffmanCoding.HuffmanNode leafC = HuffmanCoding.HuffmanNode.Leaf('c');
        HuffmanCoding.HuffmanNode leafA = HuffmanCoding.HuffmanNode.Leaf('a');
        HuffmanCoding.HuffmanNode leafT = HuffmanCoding.HuffmanNode.Leaf('t');
        HuffmanCoding.HuffmanNode leafS = HuffmanCoding.HuffmanNode.Leaf('s');
        HuffmanCoding.HuffmanNode promptTree = HuffmanCoding.HuffmanNode.Node(
                HuffmanCoding.HuffmanNode.Node(HuffmanCoding.HuffmanNode.Node(leafC, null), leafA),
                HuffmanCoding.HuffmanNode.Node(leafT, HuffmanCoding.HuffmanNode.Node(null, leafS)));
        OrderedMap<char, string> codes = HuffmanCoding.CodesFromTree(promptTree);
        OrderedMap<char, string> promptCodes = CodeMap(('c', "000"), ('a', "01"), ('t', "10"), ('s', "111"));
        Check(1, codes.MapEquals(promptCodes) && HuffmanCoding.Encode("cats", codes) == "0000110111",
                "the prompt's tree encodes 'cats' as 0000110111 | Got: " + codes);

        OrderedMap<char, int> frequencies = FreqMap(('a', 45), ('b', 13), ('c', 12), ('d', 16), ('e', 9), ('f', 5));
        codes = HuffmanCoding.HuffmanCodes(frequencies);
        long cost = TotalCost(frequencies, codes);
        Check(2, cost == 224 && cost == HuffmanCoding.OptimalCost(frequencies)
                        && SortedLengths(codes).SequenceEqual(new List<int> { 1, 3, 3, 3, 4, 4 }),
                "the textbook example: total cost 224 and code lengths 1, 3, 3, 3, 4, 4 | Got: " + codes);

        int maxLen = 0;
        foreach (string code in codes.Values)
        {
            maxLen = Math.Max(maxLen, code.Length);
        }
        long kraftScaled = 0;   // sum of 2^-len scaled by 2^maxLen, so the check is exact
        foreach (string code in codes.Values)
        {
            kraftScaled += 1L << (maxLen - code.Length);
        }
        Check(3, PrefixFree(codes) && kraftScaled == (1L << maxLen),
                "no code is a prefix of another and the code space is exactly full (Kraft sum " + kraftScaled + "/"
                        + (1L << maxLen) + ")");

        string text = "abacabadabacabaeabacabadabacabaf";
        OrderedMap<char, int> counts = new OrderedMap<char, int>();
        foreach (char ch in text)
        {
            counts.TryGetValue(ch, out int previous);
            counts.Put(ch, previous + 1);
        }
        string bits = HuffmanCoding.Encode(text, HuffmanCoding.HuffmanCodes(counts));
        bool ok = HuffmanCoding.Decode(bits, HuffmanCoding.HuffmanCodes(counts)) == text;
        Check(4, ok, "encoding then decoding gives the text back (" + bits.Length + " bits for " + text.Length
                + " characters)");

        Check(5, HuffmanCoding.HuffmanCodes(FreqMap(('x', 7))).MapEquals(CodeMap(('x', "0"))),
                "a single character still gets one bit");
        Check(6, HuffmanCoding.HuffmanCodes(new OrderedMap<char, int>()).Count == 0, "no characters, no codes");

        codes = HuffmanCoding.HuffmanCodes(FreqMap(('p', 5), ('q', 5), ('r', 5), ('s', 5)));
        Check(7, SortedLengths(codes).SequenceEqual(new List<int> { 2, 2, 2, 2 }),
                "four equal frequencies give four 2-bit codes | Got: " + codes);

        Check(8, HuffmanCoding.HuffmanCodes(frequencies).MapEquals(HuffmanCoding.HuffmanCodes(new OrderedMap<char, int>(frequencies))),
                "the same input always gives the same codes");

        try
        {
            HuffmanCoding.HuffmanCodes(FreqMap(('a', 0)));
            Check(9, false, "zero frequency | Expected: ArgumentException");
        }
        catch (ArgumentException)
        {
            Check(9, true, "non-positive frequency raises ArgumentException");
        }

        JavaRandom rng = new JavaRandom(91);
        List<OrderedMap<char, int>> bad = new List<OrderedMap<char, int>>();
        for (int round = 0; round < 300; round++)
        {
            OrderedMap<char, int> freqs = new OrderedMap<char, int>();
            int size = 2 + rng.NextInt(8);
            for (int i = 0; i < size; i++)
            {
                freqs.Put((char)('a' + i), 1 + rng.NextInt(30));
            }
            OrderedMap<char, string> randomCodes = HuffmanCoding.HuffmanCodes(freqs);
            if (TotalCost(freqs, randomCodes) != HuffmanCoding.OptimalCost(freqs) || !PrefixFree(randomCodes)
                    || !new HashSet<char>(randomCodes.Keys).SetEquals(freqs.Keys))
            {
                bad.Add(freqs);
            }
        }
        string badText = bad.Count == 0 ? "[]" : bad[0].ToString();
        Check(10, bad.Count == 0, "300 seeded random alphabets: prefix-free codes with the minimum possible total "
                + "length | Bad: " + badText);

        // Extras: decode/encode error handling.
        bool decodeFails = false;
        try
        {
            HuffmanCoding.Decode("0", CodeMap(('a', "00"), ('b', "01")));
        }
        catch (ArgumentException)
        {
            decodeFails = true;
        }
        bool encodeFails = false;
        try
        {
            HuffmanCoding.Encode("z", HuffmanCoding.HuffmanCodes(frequencies));
        }
        catch (NoSuchElementException)
        {
            encodeFails = true;
        }
        Check(11, decodeFails && encodeFails,
                "bits ending mid-code raise ArgumentException; an unknown character raises NoSuchElementException");

        return failures > 0 ? 1 : 0;
    }
}
