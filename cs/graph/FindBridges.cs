/*
 * This problem was asked by Mozilla.
 *
 * A bridge in a connected (undirected) graph is an edge that, if removed,
 * causes the graph to become disconnected. Find all the bridges in a graph
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_FindBridges;

/// <summary>Ordinal comparison helper: strings compare by UTF-16 code units, everything else by its default comparer.</summary>
public static class Ord
{
    public static int Compare<T>(T a, T b)
    {
        if (a is string sa && b is string sb)
        {
            return string.CompareOrdinal(sa, sb);
        }
        return Comparer<T>.Default.Compare(a, b);
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
        int u = r;
        r = u % bound;
        while (unchecked(u - r + m) < 0)
        {
            u = Next(31);
            r = u % bound;
        }
        return r;
    }
}

public static class FindBridges
{
    /// <summary>An undirected edge between two vertices (Python: a (u, v) tuple).</summary>
    public sealed record Edge<T>(T U, T V) : IComparable<Edge<T>> where T : notnull, IComparable<T>
    {
        /// <summary>The same edge written as (smaller, larger).</summary>
        public Edge<T> Ordered()
        {
            return Ord.Compare(U, V) <= 0 ? this : new Edge<T>(V, U);
        }

        public int CompareTo(Edge<T>? other)
        {
            if (other is null)
            {
                return 1;
            }
            int byFirst = Ord.Compare(U, other.U);
            return byFirst != 0 ? byFirst : Ord.Compare(V, other.V);
        }

        public override string ToString()
        {
            return "(" + U + ", " + V + ")";
        }
    }

    /// <summary>
    /// Tarjan's bridge-finding algorithm with a depth-first search that records, for every vertex v, its
    /// discovery time and <c>low[v]</c>: the earliest discovery time reachable from v's subtree using tree edges
    /// and at most one back edge. A tree edge (parent, v) is a bridge exactly when low[v] &gt; discovery[parent],
    /// i.e. nothing in v's subtree can reach parent or above except through that edge. Edges are tracked by
    /// their position in the input, so two parallel edges between the same pair are correctly not bridges (the
    /// second one is a way around the first), and self-loops are ignored. The DFS uses an explicit stack, so
    /// long paths cannot overflow the call stack.
    /// <para><c>edges</c> is a list of undirected edges. The graph need not be connected: bridges are reported for
    /// every component. The result is a sorted list of edges written (smaller, larger).</para>
    /// <para>Time Complexity: O(V + E)</para>
    /// <para>Space Complexity: O(V + E)</para>
    /// </summary>
    public static List<Edge<T>> Compute<T>(List<Edge<T>> edges) where T : notnull, IComparable<T>
    {
        Dictionary<T, int> id = new Dictionary<T, int>();
        List<T> names = new List<T>();
        List<List<int[]>> adjacency = new List<List<int[]>>();      // per vertex: {neighbour, edge index}
        for (int index = 0; index < edges.Count; index++)
        {
            Edge<T> edge = edges[index];
            int u = VertexId(edge.U, id, names, adjacency);
            int v = VertexId(edge.V, id, names, adjacency);
            if (u != v)
            {
                adjacency[u].Add(new int[] { v, index });
                adjacency[v].Add(new int[] { u, index });
            }
        }

        int n = names.Count;
        int[] discovery = new int[n];
        int[] low = new int[n];
        Array.Fill(discovery, -1);
        List<Edge<T>> bridges = new List<Edge<T>>();
        int clock = 0;

        int[] stackVertex = new int[n];
        int[] stackArrivalEdge = new int[n];
        int[] stackPosition = new int[n];                   // next neighbour to look at (the "iterator")

        for (int root = 0; root < n; root++)
        {
            if (discovery[root] != -1)
            {
                continue;
            }
            discovery[root] = low[root] = clock++;
            stackVertex[0] = root;
            stackArrivalEdge[0] = -1;
            stackPosition[0] = 0;
            int top = 1;
            while (top > 0)
            {
                int vertex = stackVertex[top - 1];
                int arrivalEdge = stackArrivalEdge[top - 1];
                List<int[]> neighbours = adjacency[vertex];
                bool advanced = false;
                while (stackPosition[top - 1] < neighbours.Count)
                {
                    int[] entry = neighbours[stackPosition[top - 1]++];
                    int neighbour = entry[0];
                    int edgeIndex = entry[1];
                    if (edgeIndex == arrivalEdge)
                    {
                        continue;
                    }
                    if (discovery[neighbour] != -1)
                    {
                        low[vertex] = Math.Min(low[vertex], discovery[neighbour]);      // a back edge
                    }
                    else
                    {
                        discovery[neighbour] = low[neighbour] = clock++;
                        stackVertex[top] = neighbour;
                        stackArrivalEdge[top] = edgeIndex;
                        stackPosition[top] = 0;
                        top++;
                        advanced = true;
                        break;
                    }
                }
                if (advanced)
                {
                    continue;
                }
                top--;
                if (top > 0)
                {
                    int parent = stackVertex[top - 1];
                    low[parent] = Math.Min(low[parent], low[vertex]);
                    if (low[vertex] > discovery[parent])
                    {
                        bridges.Add(new Edge<T>(names[parent], names[vertex]).Ordered());
                    }
                }
            }
        }
        bridges.Sort((x, y) => x.CompareTo(y));
        return bridges;
    }

    private static int VertexId<T>(T vertex, Dictionary<T, int> id, List<T> names, List<List<int[]>> adjacency) where T : notnull
    {
        if (id.TryGetValue(vertex, out int existing))
        {
            return existing;
        }
        int created = names.Count;
        id[vertex] = created;
        names.Add(vertex);
        adjacency.Add(new List<int[]>());
        return created;
    }

    /// <summary>Number of connected components over the vertices of <c>all</c>, using only the edges of <c>used</c>.</summary>
    private static int Components<T>(List<Edge<T>> all, List<Edge<T>> used) where T : notnull, IComparable<T>
    {
        Dictionary<T, int> index = new Dictionary<T, int>();
        foreach (Edge<T> edge in all)
        {
            index.TryAdd(edge.U, index.Count);
            index.TryAdd(edge.V, index.Count);
        }
        int[] parent = new int[index.Count];
        for (int i = 0; i < parent.Length; i++)
        {
            parent[i] = i;
        }
        foreach (Edge<T> edge in used)
        {
            parent[Find(parent, index[edge.U])] = Find(parent, index[edge.V]);
        }
        int count = 0;
        for (int i = 0; i < parent.Length; i++)
        {
            if (Find(parent, i) == i)
            {
                count++;
            }
        }
        return count;
    }

    private static int Find(int[] parent, int v)
    {
        while (parent[v] != v)
        {
            parent[v] = parent[parent[v]];
            v = parent[v];
        }
        return v;
    }

    /// <summary>Independent oracle: an edge is a bridge if deleting it increases the number of connected components.</summary>
    public static List<Edge<T>> FindBridgesByRemoval<T>(List<Edge<T>> edges) where T : notnull, IComparable<T>
    {
        int baseCount = Components(edges, edges);
        List<Edge<T>> result = new List<Edge<T>>();
        for (int i = 0; i < edges.Count; i++)
        {
            Edge<T> edge = edges[i];
            if (EqualityComparer<T>.Default.Equals(edge.U, edge.V))
            {
                continue;
            }
            List<Edge<T>> without = new List<Edge<T>>(edges.GetRange(0, i));
            without.AddRange(edges.GetRange(i + 1, edges.Count - i - 1));
            if (Components(edges, without) > baseCount)
            {
                result.Add(edge.Ordered());
            }
        }
        result.Sort((x, y) => x.CompareTo(y));
        return result;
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

    /// <summary>Edges(1, 2, 2, 3) is the edge list [(1, 2), (2, 3)].</summary>
    private static List<FindBridges.Edge<T>> Edges<T>(params T[] endpoints) where T : notnull, IComparable<T>
    {
        List<FindBridges.Edge<T>> result = new List<FindBridges.Edge<T>>();
        for (int i = 0; i + 1 < endpoints.Length; i += 2)
        {
            result.Add(new FindBridges.Edge<T>(endpoints[i], endpoints[i + 1]));
        }
        return result;
    }

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static void RunCase(int number, string name, List<FindBridges.Edge<int>> edges, List<FindBridges.Edge<int>> expected)
    {
        List<FindBridges.Edge<int>> result = FindBridges.Compute(edges);
        Check(number, result.SequenceEqual(expected), name + " | Expected: " + Fmt(expected) + ", Got: " + Fmt(result));
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<FindBridges.Edge<string>> pathLetters = Edges("A", "B", "B", "C");
        List<FindBridges.Edge<string>> letterResult = FindBridges.Compute(pathLetters);
        Check(1, letterResult.SequenceEqual(pathLetters), "path A-B-C: every edge is a bridge | Expected: " + Fmt(pathLetters)
                + ", Got: " + Fmt(letterResult));
        RunCase(2, "triangle: no bridges", Edges(1, 2, 2, 3, 3, 1), Edges<int>());
        RunCase(3, "triangle with a tail", Edges(1, 2, 2, 3, 3, 1, 3, 4), Edges(3, 4));
        RunCase(4, "two triangles joined by one edge", Edges(1, 2, 2, 3, 3, 1, 3, 4, 4, 5, 5, 6, 6, 4), Edges(3, 4));
        RunCase(5, "a tree: all edges", Edges(1, 2, 1, 3, 3, 4, 3, 5), Edges(1, 2, 1, 3, 3, 4, 3, 5));
        RunCase(6, "parallel edges are not bridges", Edges(1, 2, 1, 2, 2, 3), Edges(2, 3));
        RunCase(7, "self-loops are ignored", Edges(1, 1, 1, 2), Edges(1, 2));
        RunCase(8, "empty graph", Edges<int>(), Edges<int>());
        RunCase(9, "two components", Edges(1, 2, 3, 4, 4, 5, 5, 3), Edges(1, 2));
        RunCase(10, "square with a diagonal: none", Edges(1, 2, 2, 3, 3, 4, 4, 1, 1, 3), Edges<int>());

        int number = 10;
        number++;
        List<FindBridges.Edge<int>> path = new List<FindBridges.Edge<int>>();
        for (int i = 0; i < 5000; i++)
        {
            path.Add(new FindBridges.Edge<int>(i, i + 1));
        }
        Check(number, FindBridges.Compute(path).SequenceEqual(path), "a 5000-edge path is handled without recursion");

        number++;
        JavaRandom rng = new JavaRandom(92);
        List<List<FindBridges.Edge<int>>> bad = new List<List<FindBridges.Edge<int>>>();
        int withBridges = 0;
        int without = 0;
        for (int round = 0; round < 500; round++)
        {
            int n = 1 + rng.NextInt(8);
            List<FindBridges.Edge<int>> graph = new List<FindBridges.Edge<int>>();
            int count = rng.NextInt(13);
            for (int i = 0; i < count; i++)
            {
                graph.Add(new FindBridges.Edge<int>(rng.NextInt(n), rng.NextInt(n)));
            }
            List<FindBridges.Edge<int>> result = FindBridges.Compute(graph);
            if (result.Count == 0)
            {
                without++;
            }
            else
            {
                withBridges++;
            }
            if (!result.SequenceEqual(FindBridges.FindBridgesByRemoval(graph)))
            {
                bad.Add(graph);
            }
        }
        bool ok = bad.Count == 0 && withBridges > 50 && without > 50;
        Check(number, ok, "500 seeded random multigraphs match 'remove each edge and count components' (" + withBridges
                + " with bridges, " + without + " without) | Bad: " + (bad.Count == 0 ? "[]" : Fmt(bad[0])));

        number++;
        List<FindBridges.Edge<int>> reversed = Edges(2, 1, 3, 2);
        Check(number, FindBridges.Compute(reversed).SequenceEqual(Edges(1, 2, 2, 3)),
                "edges given as (larger, smaller) are reported as (smaller, larger)");

        return failures > 0 ? 1 : 0;
    }
}
