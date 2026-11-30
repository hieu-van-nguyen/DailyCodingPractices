/*
 * This problem was asked by Yahoo.
 *
 * Write an algorithm that computes the reversal of a directed graph. For
 * example, if a graph consists of A -> B -> C, it should become A <- B <- C
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_ReverseGraph;

/// <summary>Exact port of java.util.Random's 48-bit LCG (only what the tests need).</summary>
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

/// <summary>Structural equality for lists (the default List equality is by reference).</summary>
public sealed class ListComparer<V> : IEqualityComparer<List<V>>
    where V : notnull
{
    public bool Equals(List<V>? x, List<V>? y)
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

    public int GetHashCode(List<V> obj)
    {
        HashCode hash = new HashCode();
        foreach (V item in obj)
        {
            hash.Add(item);
        }
        return hash.ToHashCode();
    }
}

public static class ReverseGraph
{
    /// <summary>
    /// Every edge u -> v becomes v -> u. Walk each adjacency list once and append u to v's list in the new graph.
    /// Every vertex that appears anywhere (as a source or only as a target) is a key of the result, possibly with
    /// an empty list, so no vertex is lost. Parallel edges are preserved, and the input graph is not modified.
    ///
    /// graph is an adjacency list {vertex: successors}. (Java's reverseGraph is named Compute here because a
    /// member may not share its class's name in C#.)
    ///
    /// Time Complexity: O(V + E)
    /// Space Complexity: O(V + E)
    /// </summary>
    public static Dictionary<V, List<V>> Compute<V, TColl>(IDictionary<V, TColl> graph)
        where V : notnull
        where TColl : IEnumerable<V>
    {
        Dictionary<V, List<V>> reversed = new Dictionary<V, List<V>>();
        foreach (V u in graph.Keys)
        {
            reversed[u] = new List<V>();
        }
        foreach (KeyValuePair<V, TColl> entry in graph)
        {
            foreach (V v in entry.Value)
            {
                if (!reversed.TryGetValue(v, out List<V>? predecessors))
                {
                    predecessors = new List<V>();
                    reversed[v] = predecessors;
                }
                predecessors.Add(entry.Key);
            }
        }
        return reversed;
    }

    /// <summary>Counts how many times each (u, v) edge occurs.</summary>
    public static Dictionary<List<V>, int> EdgeMultiset<V, TColl>(IDictionary<V, TColl> graph)
        where V : notnull
        where TColl : IEnumerable<V>
    {
        Dictionary<List<V>, int> counts = new Dictionary<List<V>, int>(new ListComparer<V>());
        foreach (KeyValuePair<V, TColl> entry in graph)
        {
            foreach (V v in entry.Value)
            {
                List<V> edge = new List<V> { entry.Key, v };
                counts[edge] = counts.GetValueOrDefault(edge) + 1;
            }
        }
        return counts;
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

    /// <summary>Graph literal, so successor order is deterministic.</summary>
    private static Dictionary<V, List<V>> GraphOf<V>(params (V key, List<V> value)[] entries)
        where V : notnull
    {
        Dictionary<V, List<V>> graph = new Dictionary<V, List<V>>();
        foreach ((V key, List<V> value) in entries)
        {
            graph[key] = value;
        }
        return graph;
    }

    // Java's List.toString, e.g. [A, B].
    private static string FmtList<V>(IEnumerable<V> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    // Java's Map.toString for a graph, e.g. {A=[], B=[A]}.
    private static string FmtGraph<V>(Dictionary<V, List<V>> graph)
        where V : notnull
    {
        List<string> parts = new List<string>();
        foreach (KeyValuePair<V, List<V>> entry in graph)
        {
            parts.Add(entry.Key + "=" + FmtList(entry.Value));
        }
        return "{" + string.Join(", ", parts) + "}";
    }

    // Java's Map.equals for graphs: same keys, equal (ordered) lists.
    private static bool GraphEquals<V>(Dictionary<V, List<V>> a, Dictionary<V, List<V>> b)
        where V : notnull
    {
        if (a.Count != b.Count)
        {
            return false;
        }
        foreach (KeyValuePair<V, List<V>> entry in a)
        {
            if (!b.TryGetValue(entry.Key, out List<V>? other) || !entry.Value.SequenceEqual(other))
            {
                return false;
            }
        }
        return true;
    }

    // Java's Map.equals for edge multisets.
    private static bool MultisetEquals<V>(Dictionary<List<V>, int> a, Dictionary<List<V>, int> b)
        where V : notnull
    {
        if (a.Count != b.Count)
        {
            return false;
        }
        foreach (KeyValuePair<List<V>, int> entry in a)
        {
            if (!b.TryGetValue(entry.Key, out int other) || other != entry.Value)
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // A -> B -> C becomes A <- B <- C, i.e. B -> A and C -> B.
        Dictionary<string, List<string>> result = ReverseGraph.Compute(GraphOf(
            ("A", new List<string> { "B" }), ("B", new List<string> { "C" }), ("C", new List<string>())));
        Dictionary<string, List<string>> expected = GraphOf(
            ("A", new List<string>()), ("B", new List<string> { "A" }), ("C", new List<string> { "B" }));
        Check(1, GraphEquals(result, expected), "prompt example | Expected: " + FmtGraph(expected) + ", Got: " + FmtGraph(result));

        Check(2, ReverseGraph.Compute(new Dictionary<string, List<string>>()).Count == 0, "empty graph");

        Dictionary<string, List<string>> onlyTarget = ReverseGraph.Compute(GraphOf(("A", new List<string> { "B" })));
        Check(3, GraphEquals(onlyTarget, GraphOf(("A", new List<string>()), ("B", new List<string> { "A" }))),
            "a vertex that is only a target is kept | Got: " + FmtGraph(onlyTarget));

        Dictionary<int, List<int>> cycle = ReverseGraph.Compute(GraphOf(
            (1, new List<int> { 2, 3 }), (2, new List<int> { 3 }), (3, new List<int> { 1 })));
        Dictionary<int, List<int>> cycleExpected = GraphOf(
            (1, new List<int> { 3 }), (2, new List<int> { 1 }), (3, new List<int> { 1, 2 }));
        Check(4, GraphEquals(cycle, cycleExpected), "cycle with a shortcut | Expected: " + FmtGraph(cycleExpected) + ", Got: " + FmtGraph(cycle));

        Dictionary<int, List<int>> loop = ReverseGraph.Compute(GraphOf((1, new List<int> { 1 })));
        Check(5, GraphEquals(loop, GraphOf((1, new List<int> { 1 }))), "self-loop is its own reverse | Got: " + FmtGraph(loop));

        Dictionary<int, List<int>> parallel = ReverseGraph.Compute(GraphOf((1, new List<int> { 2, 2 })));
        Check(6, GraphEquals(parallel, GraphOf((1, new List<int>()), (2, new List<int> { 1, 1 }))),
            "parallel edges are preserved | Got: " + FmtGraph(parallel));

        Dictionary<string, List<string>> original = GraphOf(
            ("A", new List<string> { "B", "C" }), ("B", new List<string> { "C" }));
        Dictionary<string, List<string>> snapshot = new Dictionary<string, List<string>>();
        foreach (KeyValuePair<string, List<string>> entry in original)
        {
            snapshot[entry.Key] = new List<string>(entry.Value);
        }
        ReverseGraph.Compute(original);
        Check(7, GraphEquals(original, snapshot), "input is not modified");

        Dictionary<string, List<string>> twice = ReverseGraph.Compute(ReverseGraph.Compute(original));
        bool ok = MultisetEquals(ReverseGraph.EdgeMultiset(twice), ReverseGraph.EdgeMultiset(original))
            && new HashSet<string>(twice.Keys).SetEquals(new string[] { "A", "B", "C" });
        Check(8, ok, "reversing twice gives back the same edges");

        JavaRandom rng = new JavaRandom(39);
        int badRounds = 0;
        for (int round = 0; round < 300; round++)
        {
            int n = rng.NextInt(8);
            Dictionary<int, List<int>> graph = new Dictionary<int, List<int>>();
            for (int v = 0; v < n; v++)
            {
                List<int> successors = new List<int>();
                int count = rng.NextInt(4);
                for (int k = 0; k < count; k++)
                {
                    successors.Add(rng.NextInt(n));
                }
                graph[v] = successors;
            }
            Dictionary<List<int>, int> flipped = new Dictionary<List<int>, int>(new ListComparer<int>());
            foreach (KeyValuePair<List<int>, int> edge in ReverseGraph.EdgeMultiset(graph))
            {
                flipped[new List<int> { edge.Key[1], edge.Key[0] }] = edge.Value;
            }
            if (!MultisetEquals(ReverseGraph.EdgeMultiset(ReverseGraph.Compute(graph)), flipped))
            {
                badRounds++;
            }
        }
        Check(9, badRounds == 0, "300 seeded random graphs: the edge multiset is exactly flipped | Bad: " + badRounds);

        return failures > 0 ? 1 : 0;
    }
}
