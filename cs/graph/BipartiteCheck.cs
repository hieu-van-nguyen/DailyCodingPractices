/*
 * This problem was asked by Dropbox.
 *
 * Given an undirected graph G, check whether it is bipartite. Recall that a
 * graph is bipartite if its vertices can be divided into two independent
 * sets, U and V, such that no edge connects vertices of the same set
 *
 * (In C# the graph is a Dictionary from vertex to a collection of neighbours.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_graph_BipartiteCheck;

public static class BipartiteCheck
{
    /// <summary>
    /// Two-colour the graph with BFS. Colour a start vertex 0, give every neighbour the opposite colour, and fail
    /// on an edge whose ends already share a colour, which exposes an odd cycle. Run from every uncoloured vertex
    /// so that disconnected graphs are handled; each component is checked on its own. A self-loop joins a vertex
    /// to itself and so is never bipartite.
    ///
    /// <c>graph</c> is an adjacency list {vertex: neighbours}. An edge may be listed from one end only;
    /// vertices that appear only as neighbours are included. The empty graph is bipartite.
    ///
    /// Time Complexity: O(V + E)
    /// Space Complexity: O(V + E)
    /// </summary>
    public static bool IsBipartite<TVertex, TNeighbours>(Dictionary<TVertex, TNeighbours> graph)
        where TVertex : notnull
        where TNeighbours : IEnumerable<TVertex>
    {
        List<TVertex> order = new List<TVertex>();
        Dictionary<TVertex, List<TVertex>> adjacency = new Dictionary<TVertex, List<TVertex>>();
        Dictionary<TVertex, HashSet<TVertex>> adjacencySet = new Dictionary<TVertex, HashSet<TVertex>>();

        void EnsureVertex(TVertex node)
        {
            if (!adjacency.ContainsKey(node))
            {
                adjacency[node] = new List<TVertex>();
                adjacencySet[node] = new HashSet<TVertex>();
                order.Add(node);
            }
        }

        void AddArc(TVertex tail, TVertex head)
        {
            if (adjacencySet[tail].Add(head))
            {
                adjacency[tail].Add(head);
            }
        }

        foreach (KeyValuePair<TVertex, TNeighbours> entry in graph)
        {
            TVertex u = entry.Key;
            EnsureVertex(u);
            foreach (TVertex v in entry.Value)
            {
                EnsureVertex(v);
                AddArc(u, v);
                AddArc(v, u);
            }
        }

        Dictionary<TVertex, int> colour = new Dictionary<TVertex, int>();
        foreach (TVertex start in order)
        {
            if (colour.ContainsKey(start))
            {
                continue;
            }
            colour[start] = 0;
            Queue<TVertex> queue = new Queue<TVertex>();
            queue.Enqueue(start);
            while (queue.Count > 0)
            {
                TVertex current = queue.Dequeue();
                foreach (TVertex next in adjacency[current])
                {
                    if (!colour.ContainsKey(next))
                    {
                        colour[next] = 1 - colour[current];
                        queue.Enqueue(next);
                    }
                    else if (colour[next] == colour[current])
                    {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    /// <summary>
    /// Independent oracle: try every assignment of the vertices to two sets (a bitmask over the vertices, so at
    /// most 62 vertices).
    /// </summary>
    public static bool IsBipartiteBruteForce<TVertex, TNeighbours>(Dictionary<TVertex, TNeighbours> graph)
        where TVertex : notnull
        where TNeighbours : IEnumerable<TVertex>
    {
        List<TVertex> vertices = new List<TVertex>();
        HashSet<TVertex> seen = new HashSet<TVertex>();
        foreach (TVertex key in graph.Keys)
        {
            if (seen.Add(key))
            {
                vertices.Add(key);
            }
        }
        foreach (TNeighbours neighbours in graph.Values)
        {
            foreach (TVertex w in neighbours)
            {
                if (seen.Add(w))
                {
                    vertices.Add(w);
                }
            }
        }
        if (vertices.Count > 62)
        {
            throw new ArgumentException("the brute force supports at most 62 vertices");
        }
        Dictionary<TVertex, int> index = new Dictionary<TVertex, int>();
        for (int i = 0; i < vertices.Count; i++)
        {
            index[vertices[i]] = i;
        }
        List<int[]> edges = new List<int[]>();
        foreach (KeyValuePair<TVertex, TNeighbours> entry in graph)
        {
            foreach (TVertex v in entry.Value)
            {
                edges.Add(new int[] { index[entry.Key], index[v] });
            }
        }
        for (long assignment = 0; assignment < (1L << vertices.Count); assignment++)
        {
            bool ok = true;
            foreach (int[] edge in edges)
            {
                if (((assignment >> edge[0]) & 1) == ((assignment >> edge[1]) & 1))
                {
                    ok = false;
                    break;
                }
            }
            if (ok)
            {
                return true;
            }
        }
        return false;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG), so seeded streams match Java.</summary>
internal sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Addend = 0xBL;
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + Addend) & Mask;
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
            r = unchecked((int)((bound * (long)r) >> 31));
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

    public double NextDouble()
    {
        long high = (long)Next(26) << 27;
        long low = Next(27);
        return (high + low) * (1.0 / (1L << 53));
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

    private static string Bool(bool value)
    {
        return value ? "true" : "false";
    }

    /// <summary>Builds a graph from rows {vertex, neighbour, neighbour, ...}; a row holding only a vertex has no neighbours.</summary>
    private static Dictionary<object, List<object>> GraphOf(params object[][] rows)
    {
        Dictionary<object, List<object>> graph = new Dictionary<object, List<object>>();
        foreach (object[] row in rows)
        {
            List<object> neighbours = new List<object>();
            for (int i = 1; i < row.Length; i++)
            {
                neighbours.Add(row[i]);
            }
            graph[row[0]] = neighbours;
        }
        return graph;
    }

    private static object[] Row(params object[] values)
    {
        return values;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] names =
        {
            "empty graph", "single vertex", "one edge", "path", "even cycle (square)", "odd cycle (triangle)", "pentagon",
            "tree", "complete bipartite K2,3", "disconnected: square plus triangle", "disconnected, both bipartite",
            "self-loop", "edge listed from both ends", "odd cycle only found from the far end",
        };
        List<Dictionary<object, List<object>>> graphs = new List<Dictionary<object, List<object>>>
        {
            GraphOf(),
            GraphOf(Row(1)),
            GraphOf(Row(1, 2)),
            GraphOf(Row(1, 2), Row(2, 3), Row(3, 4)),
            GraphOf(Row(1, 2), Row(2, 3), Row(3, 4), Row(4, 1)),
            GraphOf(Row(1, 2), Row(2, 3), Row(3, 1)),
            GraphOf(Row(1, 2), Row(2, 3), Row(3, 4), Row(4, 5), Row(5, 1)),
            GraphOf(Row(1, 2, 3), Row(2, 4, 5), Row(3, 6)),
            GraphOf(Row("a", 1, 2, 3), Row("b", 1, 2, 3)),
            GraphOf(Row(1, 2), Row(2, 3), Row(3, 4), Row(4, 1), Row(5, 6), Row(6, 7), Row(7, 5)),
            GraphOf(Row(1, 2), Row(3, 4)),
            GraphOf(Row(1, 1)),
            GraphOf(Row(1, 2), Row(2, 1)),
            GraphOf(Row(1), Row(2, 3), Row(3, 4), Row(4, 2)),
        };
        bool[] expected = { true, true, true, true, true, false, false, true, true, false, true, false, true, false };

        int number = 0;
        for (int i = 0; i < names.Length; i++)
        {
            number++;
            bool result = BipartiteCheck.IsBipartite(graphs[i]);
            Check(number, result == expected[i], names[i] + " | Expected: " + Bool(expected[i]) + ", Got: " + Bool(result));
        }

        number++;
        JavaRandom rng = new JavaRandom(33);
        int bad = 0;
        bool sawTrue = false;
        bool sawFalse = false;
        for (int round = 0; round < 400; round++)
        {
            int n = rng.NextInt(8);
            Dictionary<int, List<int>> graph = new Dictionary<int, List<int>>();
            for (int v = 0; v < n; v++)
            {
                graph[v] = new List<int>();
            }
            for (int u = 0; u < n; u++)
            {
                for (int v = u; v < n; v++)
                {
                    if (rng.NextDouble() < 0.25)
                    {
                        graph[u].Add(v);
                    }
                }
            }
            bool result = BipartiteCheck.IsBipartite(graph);
            sawTrue |= result;
            sawFalse |= !result;
            if (result != BipartiteCheck.IsBipartiteBruteForce(graph))
            {
                bad++;
            }
        }
        bool ok = bad == 0 && sawTrue && sawFalse;
        Check(number, ok, "400 seeded random graphs match the two-set brute force (both outcomes occur) | Bad: " + bad);

        // Extra: a long path (BFS is iterative, so no deep recursion) and the same path closed into an odd cycle.
        number++;
        Dictionary<int, List<int>> path = new Dictionary<int, List<int>>();
        for (int v = 0; v < 200_000; v++)
        {
            path[v] = new List<int> { v + 1 };
        }
        bool pathOk = BipartiteCheck.IsBipartite(path);
        path[199_999][0] = 0;             // close 0 - 1 - ... - 199999 - 0: 200000 vertices, an even cycle
        bool evenCycle = BipartiteCheck.IsBipartite(path);
        path[199_999][0] = 1;             // 1 - ... - 199999 - 1: 199999 vertices, an odd cycle
        bool oddCycle = BipartiteCheck.IsBipartite(path);
        Check(number, pathOk && evenCycle && !oddCycle, "200000-vertex path / even cycle are bipartite, odd cycle is not");

        return failures > 0 ? 1 : 0;
    }
}
