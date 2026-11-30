/*
 * This problem was asked by Facebook.
 *
 * A graph is minimally-connected if it is connected and there is no edge
 * that can be removed while still leaving the graph connected. For example,
 * any binary tree is minimally-connected.
 *
 * Given an undirected graph, check if the graph is minimally-connected. You
 * can choose to represent the graph as either an adjacency matrix or
 * adjacency list.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_MinimallyConnected;

public static class MinimallyConnected
{
    /// <summary>An undirected edge as an unordered pair of one or two vertices (a self-loop has both ends equal).</summary>
    private readonly struct Pair<V> : IEquatable<Pair<V>> where V : notnull
    {
        public readonly V First;
        public readonly V Second;

        public Pair(V first, V second)
        {
            First = first;
            Second = second;
        }

        public bool Equals(Pair<V> other)
        {
            EqualityComparer<V> eq = EqualityComparer<V>.Default;
            return (eq.Equals(First, other.First) && eq.Equals(Second, other.Second))
                || (eq.Equals(First, other.Second) && eq.Equals(Second, other.First));
        }

        public override bool Equals(object? obj)
        {
            return obj is Pair<V> other && Equals(other);
        }

        public override int GetHashCode()
        {
            EqualityComparer<V> eq = EqualityComparer<V>.Default;
            return eq.GetHashCode(First) ^ eq.GetHashCode(Second);   // symmetric, so {a, b} and {b, a} hash alike
        }
    }

    /// <summary>Distinct undirected edges (as sets of one or two vertices) and the full vertex set of an adjacency list.</summary>
    private sealed class EdgeSet<V> where V : notnull
    {
        public readonly HashSet<V> Vertices = new HashSet<V>();
        public readonly HashSet<Pair<V>> Edges = new HashSet<Pair<V>>();
    }

    private static EdgeSet<V> MakeEdgeSet<V, TColl>(Dictionary<V, TColl> graph)
        where V : notnull
        where TColl : IEnumerable<V>
    {
        EdgeSet<V> result = new EdgeSet<V>();
        result.Vertices.UnionWith(graph.Keys);
        foreach (KeyValuePair<V, TColl> entry in graph)
        {
            foreach (V v in entry.Value)
            {
                result.Vertices.Add(v);
                result.Edges.Add(new Pair<V>(entry.Key, v));
            }
        }
        return result;
    }

    private static bool IsConnected<V>(HashSet<V> vertices, HashSet<Pair<V>> edges) where V : notnull
    {
        if (vertices.Count == 0)
        {
            return false;
        }
        Dictionary<V, List<V>> adjacency = new Dictionary<V, List<V>>();
        foreach (V v in vertices)
        {
            adjacency[v] = new List<V>();
        }
        foreach (Pair<V> edge in edges)
        {
            V first = edge.First;
            V second = edge.Second;
            adjacency[first].Add(second);
            adjacency[second].Add(first);
        }

        V start = vertices.First();
        HashSet<V> seen = new HashSet<V>();
        seen.Add(start);
        Stack<V> stack = new Stack<V>();
        stack.Push(start);
        while (stack.Count > 0)
        {
            foreach (V neighbour in adjacency[stack.Pop()])
            {
                if (seen.Add(neighbour))
                {
                    stack.Push(neighbour);
                }
            }
        }
        return seen.Count == vertices.Count;
    }

    /// <summary>
    /// A connected graph on n vertices has at least n - 1 edges, and it is minimally connected exactly when it has
    /// exactly n - 1, i.e. when it is a tree: with any extra edge there is a cycle, and an edge on a cycle can be
    /// removed without disconnecting anything; with exactly n - 1 every edge is a bridge. So: count distinct edges,
    /// require n - 1, then check connectivity with an iterative DFS.
    ///
    /// graph is an adjacency list {vertex: neighbours} of an undirected graph (listing an edge from either
    /// end or both is fine; duplicates are collapsed). A self-loop is an extra edge, so it makes the graph not
    /// minimally connected. A graph with no vertices is treated as not connected.
    ///
    /// Time Complexity: O(V + E)
    /// Space Complexity: O(V + E)
    /// </summary>
    public static bool IsMinimallyConnected<V, TColl>(Dictionary<V, TColl> graph)
        where V : notnull
        where TColl : IEnumerable<V>
    {
        EdgeSet<V> es = MakeEdgeSet(graph);
        if (es.Edges.Count != es.Vertices.Count - 1)
        {
            return false;
        }
        return IsConnected(es.Vertices, es.Edges);
    }

    /// <summary>The same check for a symmetric 0/1 adjacency matrix.</summary>
    public static bool IsMinimallyConnectedMatrix(int[][] matrix)
    {
        Dictionary<int, List<int>> graph = new Dictionary<int, List<int>>();
        for (int i = 0; i < matrix.Length; i++)
        {
            List<int> neighbours = new List<int>();
            for (int j = 0; j < matrix[i].Length; j++)
            {
                if (matrix[i][j] != 0)
                {
                    neighbours.Add(j);
                }
            }
            graph[i] = neighbours;
        }
        return IsMinimallyConnected(graph);
    }

    /// <summary>Oracle straight from the definition: connected, and removing any single edge disconnects it.</summary>
    public static bool IsMinimallyConnectedByDefinition<V, TColl>(Dictionary<V, TColl> graph)
        where V : notnull
        where TColl : IEnumerable<V>
    {
        EdgeSet<V> es = MakeEdgeSet(graph);
        if (!IsConnected(es.Vertices, es.Edges))
        {
            return false;
        }
        foreach (Pair<V> edge in es.Edges)
        {
            HashSet<Pair<V>> without = new HashSet<Pair<V>>(es.Edges);
            without.Remove(edge);
            if (IsConnected(es.Vertices, without))
            {
                return false;
            }
        }
        return true;
    }
}

// --- Test Suite ---

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        unchecked
        {
            seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
            return (int)(seed >>> (48 - bits));
        }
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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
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

    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    /// <summary>Java Map.toString() for {vertex=[neighbours]}.</summary>
    private static string FmtGraph(Dictionary<int, List<int>> graph)
    {
        return "{" + string.Join(", ", graph.Select(entry => entry.Key + "=[" + string.Join(", ", entry.Value) + "]")) + "}";
    }

    /// <summary>A neighbour list of mixed-type vertices (Java List.of(...) in the fixtures).</summary>
    private static List<object> L(params object[] items)
    {
        return new List<object>(items);
    }

    /// <summary>Builds a heterogeneous-looking fixture map from alternating key / neighbour-list arguments.</summary>
    private static Dictionary<object, IEnumerable<object>> MapOf(params object[] pairs)
    {
        Dictionary<object, IEnumerable<object>> m = new Dictionary<object, IEnumerable<object>>();
        for (int i = 0; i < pairs.Length; i += 2)
        {
            m[pairs[i]] = (IEnumerable<object>)pairs[i + 1];
        }
        return m;
    }

    /// <summary>Java's raw-typed wrapper around the generic check (the fixtures hold Object vertices).</summary>
    private static bool IsMinimallyConnectedRaw(Dictionary<object, IEnumerable<object>> graph)
    {
        return MinimallyConnected.IsMinimallyConnected(graph);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string> names = new List<string>();
        List<Dictionary<object, IEnumerable<object>>> graphs = new List<Dictionary<object, IEnumerable<object>>>();
        List<bool> expecteds = new List<bool>();

        names.Add("binary tree");
        graphs.Add(MapOf(1, L(2, 3), 2, L(4, 5), 3, L(), 4, L(), 5, L()));
        expecteds.Add(true);
        names.Add("path");
        graphs.Add(MapOf("a", L("b"), "b", L("c")));
        expecteds.Add(true);
        names.Add("triangle (cycle)");
        graphs.Add(MapOf(1, L(2, 3), 2, L(3)));
        expecteds.Add(false);
        names.Add("disconnected");
        graphs.Add(MapOf(1, L(2), 3, L(4)));
        expecteds.Add(false);
        names.Add("single vertex");
        graphs.Add(MapOf(1, L()));
        expecteds.Add(true);
        names.Add("two isolated vertices");
        graphs.Add(MapOf(1, L(), 2, L()));
        expecteds.Add(false);
        names.Add("empty graph");
        graphs.Add(MapOf());
        expecteds.Add(false);
        names.Add("cycle plus a tail");
        graphs.Add(MapOf(1, L(2), 2, L(3), 3, L(1, 4)));
        expecteds.Add(false);
        names.Add("edge listed from both ends");
        graphs.Add(MapOf(1, L(2), 2, L(1)));
        expecteds.Add(true);
        names.Add("self-loop on a single vertex");
        graphs.Add(MapOf(1, L(1)));
        expecteds.Add(false);
        names.Add("connected with a cycle but n-1 edges is impossible; 4-cycle");
        graphs.Add(MapOf(1, L(2), 2, L(3), 3, L(4), 4, L(1)));
        expecteds.Add(false);

        for (int i = 0; i < names.Count; i++)
        {
            bool result = IsMinimallyConnectedRaw(graphs[i]);
            Check(i + 1, result == expecteds[i], names[i] + " | Expected: " + B(expecteds[i]) + ", Got: " + B(result));
        }

        int testNumber = names.Count + 1;
        int[][] matrixTree = { new[] { 0, 1, 0 }, new[] { 1, 0, 1 }, new[] { 0, 1, 0 } };
        int[][] matrixCycle = { new[] { 0, 1, 1 }, new[] { 1, 0, 1 }, new[] { 1, 1, 0 } };
        Check(testNumber, MinimallyConnected.IsMinimallyConnectedMatrix(matrixTree) && !MinimallyConnected.IsMinimallyConnectedMatrix(matrixCycle),
                "adjacency matrix: path is minimal, triangle is not");

        testNumber++;
        JavaRandom rng = new JavaRandom(5);
        List<Dictionary<int, List<int>>> disagreements = new List<Dictionary<int, List<int>>>();
        SortedSet<bool> seen = new SortedSet<bool>();
        for (int round = 0; round < 600; round++)
        {
            int n = 1 + rng.NextInt(6);
            Dictionary<int, List<int>> graph = new Dictionary<int, List<int>>();
            for (int v = 0; v < n; v++)
            {
                graph[v] = new List<int>();
            }
            for (int u = 0; u < n; u++)
            {
                for (int v = u + 1; v < n; v++)
                {
                    if (rng.NextDouble() < 0.35)
                    {
                        graph[u].Add(v);
                    }
                }
            }
            bool fast = MinimallyConnected.IsMinimallyConnected(graph);
            seen.Add(fast);
            if (fast != MinimallyConnected.IsMinimallyConnectedByDefinition(graph))
            {
                disagreements.Add(graph);
            }
        }
        string badText = "[" + string.Join(", ", disagreements.Take(2).Select(d => FmtGraph(d))) + "]";
        string outcomesText = "[" + string.Join(", ", seen.Select(s => B(s))) + "]";
        Check(testNumber, disagreements.Count == 0 && seen.Count == 2, "600 seeded random graphs match the "
                + "remove-any-edge definition (both outcomes occur) | Bad: "
                + badText + ", outcomes: " + outcomesText);

        return failures > 0 ? 1 : 0;
    }
}
