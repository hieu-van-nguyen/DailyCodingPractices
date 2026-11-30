/*
 * This problem was asked by Microsoft.
 *
 * Recall that the minimum spanning tree is the subset of edges of a tree
 * that connect all its vertices with the smallest possible total edge
 * weight. Given an undirected graph with weighted edges, compute the
 * maximum weight spanning tree
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_MaximumSpanningTree;

/// <summary>An undirected weighted edge (u, v, weight).</summary>
public record Edge<T>(T U, T V, long Weight)
{
    // Java record toString format: Edge[u=a, v=b, weight=3]
    public override string ToString()
    {
        return $"Edge[u={U}, v={V}, weight={Weight}]";
    }
}

/// <summary>The total weight and the chosen edges, in the order chosen (Python's (total_weight, chosen_edges) tuple).</summary>
public record Result<T>(long Total, List<Edge<T>> Chosen);

public static class MaximumSpanningTree
{
    /// <summary>
    /// Kruskal's algorithm run from the heaviest edge down: sort the edges by weight descending and keep an edge
    /// exactly when it joins two groups not yet connected (tracked with a union-find structure), skipping edges that
    /// would close a cycle. The same exchange argument that makes Kruskal optimal for minimum trees works for maximum
    /// ones (it is the minimum spanning tree of the negated weights).
    ///
    /// edges is a list of (u, v, weight); weights may be negative or equal, parallel edges and self-loops
    /// are fine (loops are never chosen). vertices lists extra vertices that have no edges. Returns the total
    /// weight and the chosen edges in the order chosen. A graph with one vertex yields (0, []). Throws
    /// ArgumentException if the graph is disconnected, since no spanning tree exists. Weights are
    /// longs and the total is accumulated with checked arithmetic (like Math.addExact).
    /// (Java's maximumSpanningTree is named Compute here: a member may not share its enclosing type's name.)
    ///
    /// Time Complexity: O(E log E)
    /// Space Complexity: O(V)
    /// </summary>
    public static Result<T> Compute<T>(List<Edge<T>> edges, IEnumerable<T> vertices) where T : notnull
    {
        List<T> allVertices = DistinctVertices(edges, vertices);

        Dictionary<T, T> parent = new Dictionary<T, T>();
        foreach (T v in allVertices)
        {
            parent[v] = v;
        }

        List<Edge<T>> sorted = edges.OrderByDescending(x => x.Weight).ToList();   // stable, heaviest first

        List<Edge<T>> chosen = new List<Edge<T>>();
        long total = 0;
        foreach (Edge<T> edge in sorted)
        {
            T rootU = Find(parent, edge.U);
            T rootV = Find(parent, edge.V);
            if (!EqualityComparer<T>.Default.Equals(rootU, rootV))
            {
                parent[rootU] = rootV;
                chosen.Add(edge);
                total = checked(total + edge.Weight);
            }
        }

        if (chosen.Count != Math.Max(allVertices.Count - 1, 0))
        {
            throw new ArgumentException("graph is not connected, so it has no spanning tree");
        }
        return new Result<T>(total, chosen);
    }

    public static Result<T> Compute<T>(List<Edge<T>> edges) where T : notnull
    {
        return Compute(edges, new List<T>());
    }

    /// <summary>Distinct vertices in insertion order (Java LinkedHashSet): the extra vertices first, then edge endpoints.</summary>
    private static List<T> DistinctVertices<T>(List<Edge<T>> edges, IEnumerable<T> vertices) where T : notnull
    {
        List<T> ordered = new List<T>();
        HashSet<T> seen = new HashSet<T>();
        foreach (T v in vertices)
        {
            if (seen.Add(v))
            {
                ordered.Add(v);
            }
        }
        foreach (Edge<T> edge in edges)
        {
            if (seen.Add(edge.U))
            {
                ordered.Add(edge.U);
            }
            if (seen.Add(edge.V))
            {
                ordered.Add(edge.V);
            }
        }
        return ordered;
    }

    private static T Find<T>(Dictionary<T, T> parent, T v) where T : notnull
    {
        while (!EqualityComparer<T>.Default.Equals(parent[v], v))
        {
            parent[v] = parent[parent[v]];          // path halving
            v = parent[v];
        }
        return v;
    }

    /// <summary>Independent oracle: try every set of V - 1 edges, keep those that connect everything.</summary>
    public static long MaximumSpanningTreeWeightBruteForce<T>(List<Edge<T>> edges, IEnumerable<T> vertices) where T : notnull
    {
        List<T> allVertices = DistinctVertices(edges, vertices);
        int n = allVertices.Count;
        if (n <= 1)
        {
            return 0;
        }
        long[] best = { 0 };
        bool[] found = { false };
        Combine(edges, n - 1, 0, new List<Edge<T>>(), allVertices, best, found);
        if (!found[0])
        {
            throw new ArgumentException("graph is not connected");
        }
        return best[0];
    }

    public static long MaximumSpanningTreeWeightBruteForce<T>(List<Edge<T>> edges) where T : notnull
    {
        return MaximumSpanningTreeWeightBruteForce(edges, new List<T>());
    }

    private static void Combine<T>(List<Edge<T>> edges, int size, int start, List<Edge<T>> subset, List<T> vertices,
                                   long[] best, bool[] found) where T : notnull
    {
        if (subset.Count == size)
        {
            HashSet<T> reached = new HashSet<T>();
            reached.Add(vertices[0]);
            bool grew = true;
            while (grew)
            {
                grew = false;
                foreach (Edge<T> e in subset)
                {
                    if (reached.Contains(e.U) != reached.Contains(e.V))
                    {
                        reached.Add(e.U);
                        reached.Add(e.V);
                        grew = true;
                    }
                }
            }
            if (reached.Count == vertices.Count)
            {
                long weight = 0;
                foreach (Edge<T> e in subset)
                {
                    weight += e.Weight;
                }
                if (!found[0] || weight > best[0])
                {
                    best[0] = weight;
                    found[0] = true;
                }
            }
            return;
        }
        for (int i = start; i < edges.Count; i++)
        {
            subset.Add(edges[i]);
            Combine(edges, size, i + 1, subset, vertices, best, found);
            subset.RemoveAt(subset.Count - 1);
        }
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

    private static Edge<T> E<T>(T u, T v, long w)
    {
        return new Edge<T>(u, v, w);
    }

    /// <summary>Java List.toString() of edges: [Edge[u=1, v=2, weight=3], ...]; "null" for null.</summary>
    private static string Fmt<T>(List<Edge<T>>? edges)
    {
        if (edges == null)
        {
            return "null";
        }
        return "[" + string.Join(", ", edges.Select(x => x.ToString())) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Result<string> r = MaximumSpanningTree.Compute(new List<Edge<string>> { E("a", "b", 1), E("b", "c", 2), E("a", "c", 3) });
        Check(1, r.Total == 5 && r.Chosen.Count == 2,
                $"triangle keeps the two heaviest edges | Expected: 5, Got: {r.Total}, {Fmt(r.Chosen)}");

        Result<int> ri = MaximumSpanningTree.Compute(new List<Edge<int>> { E(1, 2, 10), E(2, 3, 5), E(3, 4, 7), E(1, 4, 2), E(1, 3, 9) });
        Check(2, ri.Total == 26, $"4 vertices: 10 + 9 + 7 | Expected: 26, Got: {ri.Total}, {Fmt(ri.Chosen)}");

        Result<string> single = MaximumSpanningTree.Compute(new List<Edge<string>>(), new List<string> { "x" });
        Check(3, single.Total == 0 && single.Chosen.Count == 0, "one vertex, no edges");

        ri = MaximumSpanningTree.Compute(new List<Edge<int>> { E(1, 2, -4), E(2, 3, -1), E(1, 3, -9) });
        Check(4, ri.Total == -5, $"all weights negative: the least negative edges win | Expected: -5, Got: {ri.Total}");

        ri = MaximumSpanningTree.Compute(new List<Edge<int>> { E(1, 1, 100), E(1, 2, 3), E(1, 2, 8) });
        Check(5, ri.Total == 8 && ri.Chosen.SequenceEqual(new List<Edge<int>> { E(1, 2, 8) }),
                $"self-loops are ignored and the heavier parallel edge wins | Got: {ri.Total}, {Fmt(ri.Chosen)}");

        string[] names = { "two components", "an isolated extra vertex" };
        List<List<Edge<int>>> graphEdges = new List<List<Edge<int>>>
        {
            new List<Edge<int>> { E(1, 2, 5L), E(3, 4, 6L) },
            new List<Edge<int>> { E(1, 2, 5L) }
        };
        List<List<int>> graphVertices = new List<List<int>> { new List<int>(), new List<int> { 9 } };
        for (int i = 0; i < 2; i++)
        {
            try
            {
                MaximumSpanningTree.Compute(graphEdges[i], graphVertices[i]);
                Check(6 + i, false, names[i] + " | Expected: IllegalArgumentException");
            }
            catch (ArgumentException)
            {
                Check(6 + i, true, names[i] + " raises IllegalArgumentException");
            }
        }

        JavaRandom rng = new JavaRandom(53);
        int bad = 0;
        int tested = 0;
        List<Edge<int>>? firstBad = null;
        for (int round = 0; round < 300; round++)
        {
            int n = 1 + rng.NextInt(6);
            List<Edge<int>> edges = new List<Edge<int>>();
            for (int u = 0; u < n; u++)
            {
                for (int v = u + 1; v < n; v++)
                {
                    if (rng.NextDouble() < 0.6)
                    {
                        edges.Add(E(u, v, rng.NextInt(15) - 5));
                    }
                }
            }
            List<int> vertices = new List<int>();
            for (int v = 0; v < n; v++)
            {
                vertices.Add(v);
            }
            long expected;
            try
            {
                expected = MaximumSpanningTree.MaximumSpanningTreeWeightBruteForce(edges, vertices);
            }
            catch (ArgumentException)
            {
                continue;                                  // disconnected sample: covered by tests 6 and 7
            }
            tested++;
            Result<int> got = MaximumSpanningTree.Compute(edges, vertices);
            long sum = 0;
            foreach (Edge<int> edge in got.Chosen)
            {
                sum += edge.Weight;
            }
            if (got.Total != expected || got.Chosen.Count != n - 1 || sum != got.Total)
            {
                bad++;
                if (firstBad == null)
                {
                    firstBad = edges;
                }
            }
        }
        Check(8, bad == 0 && tested > 50, tested + " connected random graphs match the exhaustive best tree | Bad: " + Fmt(firstBad));

        return failures > 0 ? 1 : 0;
    }
}
