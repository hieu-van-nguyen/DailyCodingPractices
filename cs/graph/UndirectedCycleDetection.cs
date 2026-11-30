/*
 * This problem was asked by Pandora.
 *
 * Given an undirected graph, determine if it contains a cycle.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_graph_UndirectedCycleDetection;

public static class UndirectedCycleDetection
{
    /// <summary>An undirected edge between two vertices (U == V is a self-loop).</summary>
    public record Edge<T>(T U, T V)
    {
        public override string ToString()
        {
            return $"Edge[u={U}, v={V}]";
        }
    }

    private record Arc<T>(T To, int EdgeIndex);

    private record Visit<T>(T Vertex, int ArrivalEdge);

    private static void AddArc<T>(Dictionary<T, List<Arc<T>>> adjacency, List<T> order, T key, Arc<T> arc)
        where T : notnull
    {
        if (!adjacency.TryGetValue(key, out List<Arc<T>>? arcs))
        {
            arcs = new List<Arc<T>>();
            adjacency[key] = arcs;
            order.Add(key);
        }
        arcs.Add(arc);
    }

    /// <summary>
    /// Iterative depth-first search over an edge list. Walking from a vertex, any edge that leads to an
    /// already-visited vertex, other than the very edge we arrived by, closes a cycle. Edges are identified by
    /// their position in the list rather than by their endpoints, so that
    /// two parallel edges between the same vertices ARE a cycle (the second is a different edge from the one
    /// arrived by), and a self-loop (u, u) IS a cycle.
    /// Each connected component is searched separately.
    ///
    /// (The graph is given as edges rather than an adjacency list, because an adjacency list cannot tell one
    /// friendship listed twice from two real parallel edges. EdgesFromAdjacency converts a symmetric
    /// adjacency list, treating a repeated pair as one edge.)
    ///
    /// Time Complexity: O(V + E)
    /// Space Complexity: O(V + E)
    /// </summary>
    public static bool HasCycle<T>(List<Edge<T>> edges) where T : notnull
    {
        var adjacency = new Dictionary<T, List<Arc<T>>>();
        var order = new List<T>();   // insertion order of the vertices (like a LinkedHashMap)
        for (int index = 0; index < edges.Count; index++)
        {
            T u = edges[index].U;
            T v = edges[index].V;
            if (EqualityComparer<T>.Default.Equals(u, v))
            {
                return true;
            }
            AddArc(adjacency, order, u, new Arc<T>(v, index));
            AddArc(adjacency, order, v, new Arc<T>(u, index));
        }

        var visited = new HashSet<T>();
        foreach (T root in order)
        {
            if (visited.Contains(root))
            {
                continue;
            }
            visited.Add(root);
            var stack = new Stack<Visit<T>>();                  // (vertex, edge used to reach it)
            stack.Push(new Visit<T>(root, -1));
            while (stack.Count > 0)
            {
                Visit<T> current = stack.Pop();
                foreach (Arc<T> arc in adjacency[current.Vertex])
                {
                    if (arc.EdgeIndex == current.ArrivalEdge)
                    {
                        continue;
                    }
                    if (visited.Contains(arc.To))
                    {
                        return true;
                    }
                    visited.Add(arc.To);
                    stack.Push(new Visit<T>(arc.To, arc.EdgeIndex));
                }
            }
        }
        return false;
    }

    /// <summary>
    /// Turns a map {vertex to neighbours} into an edge list. In an undirected graph every edge appears at both
    /// ends (u lists v and v lists u), so the mirrored entries collapse into one edge: between two different
    /// vertices the multiplicity is the larger of the two directed counts (listing a pair twice from the same
    /// side means two parallel edges). A vertex listing itself is a self-loop, once per listing.
    /// </summary>
    public static List<Edge<T>> EdgesFromAdjacency<T>(Dictionary<T, List<T>> graph) where T : notnull
    {
        var counts = new Dictionary<Edge<T>, int>();
        var countOrder = new List<Edge<T>>();   // insertion order of the keys (like a LinkedHashMap)
        foreach (KeyValuePair<T, List<T>> entry in graph)
        {
            foreach (T v in entry.Value)
            {
                var key = new Edge<T>(entry.Key, v);
                if (counts.TryGetValue(key, out int existing))
                {
                    counts[key] = existing + 1;
                }
                else
                {
                    counts[key] = 1;
                    countOrder.Add(key);
                }
            }
        }
        var edges = new List<Edge<T>>();
        var done = new HashSet<(T, T)>();
        foreach (Edge<T> key in countOrder)
        {
            T u = key.U;
            T v = key.V;
            int count = counts[key];
            if (EqualityComparer<T>.Default.Equals(u, v))
            {
                for (int i = 0; i < count; i++)
                {
                    edges.Add(new Edge<T>(u, v));
                }
                continue;
            }
            if (done.Contains((u, v)))
            {
                continue;
            }
            done.Add((u, v));
            done.Add((v, u));
            int reverseCount;
            if (!counts.TryGetValue(new Edge<T>(v, u), out reverseCount))
            {
                reverseCount = 0;
            }
            int multiplicity = Math.Max(count, reverseCount);
            for (int i = 0; i < multiplicity; i++)
            {
                edges.Add(new Edge<T>(u, v));
            }
        }
        return edges;
    }

    /// <summary>
    /// Independent oracle: a graph is a forest exactly when E = V - C (edges = vertices - components); any extra
    /// edge, including a parallel edge or a self-loop, means a cycle. Components come from union-find.
    /// </summary>
    public static bool HasCycleByCounting<T>(List<Edge<T>> edges) where T : notnull
    {
        var parent = new Dictionary<T, T>();
        foreach (Edge<T> edge in edges)
        {
            T rootU = Find(parent, edge.U);
            T rootV = Find(parent, edge.V);
            parent[rootU] = rootV;
        }
        var vertices = new HashSet<T>();
        foreach (Edge<T> edge in edges)
        {
            vertices.Add(edge.U);
            vertices.Add(edge.V);
        }
        var roots = new HashSet<T>();
        foreach (T v in vertices)
        {
            roots.Add(Find(parent, v));
        }
        return edges.Count > vertices.Count - roots.Count;
    }

    private static T Find<T>(Dictionary<T, T> parent, T start) where T : notnull
    {
        T v = start;
        parent.TryAdd(v, v);
        while (!EqualityComparer<T>.Default.Equals(parent[v], v))
        {
            parent[v] = parent[parent[v]];
            v = parent[v];
        }
        return v;
    }
}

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

    /// <summary>Edge list from flat pairs: Ints(1, 2, 2, 3) is [(1, 2), (2, 3)].</summary>
    private static List<UndirectedCycleDetection.Edge<int>> Ints(params int[] flat)
    {
        var edges = new List<UndirectedCycleDetection.Edge<int>>();
        for (int i = 0; i < flat.Length; i += 2)
        {
            edges.Add(new UndirectedCycleDetection.Edge<int>(flat[i], flat[i + 1]));
        }
        return edges;
    }

    private static string Lower(bool value)
    {
        return value ? "true" : "false";
    }

    private static int testNumber = 0;

    private static void Expect(string name, bool result, bool expected)
    {
        testNumber++;
        Check(testNumber, result == expected, name + " | Expected: " + Lower(expected) + ", Got: " + Lower(result));
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Expect("empty graph", UndirectedCycleDetection.HasCycle(Ints()), false);
        Expect("single edge", UndirectedCycleDetection.HasCycle(Ints(1, 2)), false);
        Expect("path", UndirectedCycleDetection.HasCycle(Ints(1, 2, 2, 3, 3, 4)), false);
        Expect("triangle", UndirectedCycleDetection.HasCycle(Ints(1, 2, 2, 3, 3, 1)), true);
        Expect("tree", UndirectedCycleDetection.HasCycle(Ints(1, 2, 1, 3, 2, 4, 2, 5)), false);
        Expect("tree plus one edge", UndirectedCycleDetection.HasCycle(Ints(1, 2, 1, 3, 2, 4, 2, 5, 4, 5)), true);
        Expect("self-loop", UndirectedCycleDetection.HasCycle(Ints(1, 1)), true);
        Expect("parallel edges", UndirectedCycleDetection.HasCycle(Ints(1, 2, 1, 2)), true);
        Expect("cycle in the second component", UndirectedCycleDetection.HasCycle(Ints(1, 2, 3, 4, 4, 5, 5, 3)), true);
        Expect("two separate trees", UndirectedCycleDetection.HasCycle(Ints(1, 2, 3, 4)), false);
        var square = new List<UndirectedCycleDetection.Edge<char>>
        {
            new UndirectedCycleDetection.Edge<char>('a', 'b'),
            new UndirectedCycleDetection.Edge<char>('b', 'c'),
            new UndirectedCycleDetection.Edge<char>('c', 'd'),
            new UndirectedCycleDetection.Edge<char>('d', 'a'),
        };
        Expect("a 4-cycle", UndirectedCycleDetection.HasCycle(square), true);
        Expect("reversed duplicate of the same pair", UndirectedCycleDetection.HasCycle(Ints(1, 2, 2, 1)), true);

        testNumber++;
        var mirrored = new Dictionary<int, List<int>>();
        mirrored[0] = new List<int> { 1, 2 };
        mirrored[1] = new List<int> { 0, 3 };
        mirrored[2] = new List<int> { 0 };
        mirrored[3] = new List<int> { 1 };
        var cyclic = new Dictionary<int, List<int>>();
        cyclic[0] = new List<int> { 1, 2 };
        cyclic[1] = new List<int> { 0, 2 };
        cyclic[2] = new List<int> { 0, 1 };
        bool adjacencyOk = !UndirectedCycleDetection.HasCycle(UndirectedCycleDetection.EdgesFromAdjacency(mirrored))
                && UndirectedCycleDetection.HasCycle(UndirectedCycleDetection.EdgesFromAdjacency(cyclic))
                && UndirectedCycleDetection.EdgesFromAdjacency(mirrored).Count == 3
                && UndirectedCycleDetection.EdgesFromAdjacency(cyclic).Count == 3;
        Check(testNumber, adjacencyOk,
                "adjacency-list input: mirrored entries are one edge (a tree is acyclic), a triangle is a cycle");

        testNumber++;
        var rng = new JavaRandom(103);
        int bad = 0;
        int cyclicCount = 0;
        int acyclicCount = 0;
        string firstBad = "";
        for (int round = 0; round < 1500; round++)
        {
            int n = 1 + rng.NextInt(8);
            int count = rng.NextInt(9);
            var randomEdges = new List<UndirectedCycleDetection.Edge<int>>();
            for (int i = 0; i < count; i++)
            {
                int endpointU = rng.NextInt(n);
                int endpointV = rng.NextInt(n);
                randomEdges.Add(new UndirectedCycleDetection.Edge<int>(endpointU, endpointV));
            }
            bool found = UndirectedCycleDetection.HasCycle(randomEdges);
            if (found)
            {
                cyclicCount++;
            }
            else
            {
                acyclicCount++;
            }
            if (found != UndirectedCycleDetection.HasCycleByCounting(randomEdges))
            {
                if (bad == 0)
                {
                    firstBad = "[" + string.Join(", ", randomEdges) + "]";
                }
                bad++;
            }
        }
        Check(testNumber, bad == 0 && cyclicCount > 100 && acyclicCount > 100,
                "1500 seeded random multigraphs match the E > V - C oracle (" + cyclicCount + " cyclic, " + acyclicCount
                        + " acyclic) | Bad: " + bad + " " + firstBad);

        testNumber++;
        var path = new List<UndirectedCycleDetection.Edge<int>>();
        for (int k = 0; k < 100_000; k++)
        {
            path.Add(new UndirectedCycleDetection.Edge<int>(k, k + 1));
        }
        bool pathAcyclic = !UndirectedCycleDetection.HasCycle(path);
        var ring = new List<UndirectedCycleDetection.Edge<int>>(path);
        ring.Add(new UndirectedCycleDetection.Edge<int>(100_000, 0));
        Check(testNumber, pathAcyclic && UndirectedCycleDetection.HasCycle(ring),
                "a 100000-edge path, then closed into a ring (no recursion)");

        return failures > 0 ? 1 : 0;
    }
}
