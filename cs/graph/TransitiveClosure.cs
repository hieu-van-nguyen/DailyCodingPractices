/*
 * This problem was asked by Microsoft.
 *
 * The transitive closure of a graph is a measure of which vertices are
 * reachable from other vertices. It can be represented as a matrix M, where
 * M[i][j] == 1 if there is a path between vertices i and j, and otherwise 0.
 *
 * For example, suppose we are given the following graph in adjacency list
 * form:
 *
 * int[][] graph = {
 *     {0, 1, 3},
 *     {1, 2},
 *     {2},
 *     {3}
 * };
 *
 * The transitive closure of this graph would be:
 *
 * [1, 1, 1, 1]
 * [0, 1, 1, 0]
 * [0, 0, 1, 0]
 * [0, 0, 0, 1]
 *
 * Given a graph, find its transitive closure.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_TransitiveClosure;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = unchecked((initialSeed ^ 0x5DEECE66DL) & Mask);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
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
}

public static class TransitiveClosure
{
    /// <summary>
    /// Search from every vertex. graph[i] lists the vertices that vertex i has a (directed) edge to; a
    /// breadth-first search from i marks everything reachable from it, and that set is row i of the matrix. Every
    /// vertex reaches itself (the prompt's matrix has 1s on the diagonal, whether or not the adjacency list
    /// mentions a self-loop), so the closure is the reflexive-transitive one. Neighbour indices outside 0..n-1
    /// raise ArgumentException. (Java name transitiveClosure; renamed Compute because a member may not share its
    /// enclosing type's name in C#.)
    ///
    /// Time Complexity: O(V * (V + E))
    /// Space Complexity: O(V^2) for the matrix
    /// </summary>
    public static int[][] Compute(int[][] graph)
    {
        int n = graph.Length;
        foreach (int[] neighbours in graph)
        {
            foreach (int v in neighbours)
            {
                if (v < 0 || v >= n)
                {
                    throw new ArgumentException("vertex " + v + " is outside 0.." + (n - 1));
                }
            }
        }

        int[][] closure = new int[n][];
        for (int start = 0; start < n; start++)
        {
            int[] seen = new int[n];
            seen[start] = 1;
            Queue<int> queue = new Queue<int>();
            queue.Enqueue(start);
            while (queue.Count > 0)
            {
                int u = queue.Dequeue();
                foreach (int v in graph[u])
                {
                    if (seen[v] == 0)
                    {
                        seen[v] = 1;
                        queue.Enqueue(v);
                    }
                }
            }
            closure[start] = seen;
        }
        return closure;
    }

    /// <summary>
    /// Independent method (Warshall's algorithm): allow one more vertex k at a time as an intermediate stop, so
    /// reach[i][j] becomes true if i reaches k and k reaches j.
    ///
    /// Time Complexity: O(V^3)
    /// Space Complexity: O(V^2)
    /// </summary>
    public static int[][] TransitiveClosureWarshall(int[][] graph)
    {
        int n = graph.Length;
        int[][] reach = new int[n][];
        for (int row = 0; row < n; row++)
        {
            reach[row] = new int[n];
        }
        for (int i = 0; i < n; i++)
        {
            reach[i][i] = 1;
        }
        for (int u = 0; u < n; u++)
        {
            foreach (int v in graph[u])
            {
                reach[u][v] = 1;
            }
        }
        for (int k = 0; k < n; k++)
        {
            for (int i = 0; i < n; i++)
            {
                if (reach[i][k] != 0)
                {
                    for (int j = 0; j < n; j++)
                    {
                        if (reach[k][j] != 0)
                        {
                            reach[i][j] = 1;
                        }
                    }
                }
            }
        }
        return reach;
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

    // Arrays.deepEquals for int[][].
    private static bool DeepEquals(int[][] left, int[][] right)
    {
        if (left.Length != right.Length)
        {
            return false;
        }
        for (int i = 0; i < left.Length; i++)
        {
            if (!left[i].SequenceEqual(right[i]))
            {
                return false;
            }
        }
        return true;
    }

    // Arrays.deepToString for int[][]: [[1, 1], [0, 1]].
    private static string DeepToString(int[][] matrix)
    {
        return "[" + string.Join(", ", matrix.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] graph = new int[][] { new int[] { 0, 1, 3 }, new int[] { 1, 2 }, new int[] { 2 }, new int[] { 3 } };
        int[][] expected = new int[][]
        {
            new int[] { 1, 1, 1, 1 },
            new int[] { 0, 1, 1, 0 },
            new int[] { 0, 0, 1, 0 },
            new int[] { 0, 0, 0, 1 }
        };
        int[][] result = TransitiveClosure.Compute(graph);
        Check(1, DeepEquals(result, expected), "prompt example | Got: " + DeepToString(result));

        Check(2, DeepEquals(TransitiveClosure.Compute(new int[0][]), new int[0][]), "empty graph");
        Check(3, DeepEquals(TransitiveClosure.Compute(new int[][] { new int[0] }), new int[][] { new int[] { 1 } }),
                "one vertex reaches itself");

        result = TransitiveClosure.Compute(new int[][] { new int[] { 1 }, new int[] { 2 }, new int[] { 3 }, new int[0] });
        expected = new int[][] { new int[] { 1, 1, 1, 1 }, new int[] { 0, 1, 1, 1 }, new int[] { 0, 0, 1, 1 }, new int[] { 0, 0, 0, 1 } };
        Check(4, DeepEquals(result, expected),
                "a path 0 -> 1 -> 2 -> 3 reaches forward only | Got: " + DeepToString(result));

        result = TransitiveClosure.Compute(new int[][] { new int[] { 1 }, new int[] { 2 }, new int[] { 0 } });
        Check(5, DeepEquals(result, new int[][] { new int[] { 1, 1, 1 }, new int[] { 1, 1, 1 }, new int[] { 1, 1, 1 } }),
                "a cycle makes everything reach everything | Got: " + DeepToString(result));

        result = TransitiveClosure.Compute(new int[][] { new int[] { 1 }, new int[] { 0 }, new int[] { 3 }, new int[] { 2 } });
        expected = new int[][] { new int[] { 1, 1, 0, 0 }, new int[] { 1, 1, 0, 0 }, new int[] { 0, 0, 1, 1 }, new int[] { 0, 0, 1, 1 } };
        Check(6, DeepEquals(result, expected),
                "two separate components | Got: " + DeepToString(result));

        bool raised = false;
        try
        {
            TransitiveClosure.Compute(new int[][] { new int[] { 1 }, new int[] { 5 } });
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(7, raised, "neighbour out of range raises IllegalArgumentException");

        JavaRandom rng = new JavaRandom(74);
        int bad = 0;
        string firstBad = "";
        for (int round = 0; round < 400; round++)
        {
            int n = rng.NextInt(9);
            int[][] randomGraph = new int[n][];
            for (int i = 0; i < n; i++)
            {
                randomGraph[i] = new int[rng.NextInt(3)];
                for (int j = 0; j < randomGraph[i].Length; j++)
                {
                    randomGraph[i][j] = rng.NextInt(n);
                }
            }
            if (!DeepEquals(TransitiveClosure.Compute(randomGraph), TransitiveClosure.TransitiveClosureWarshall(randomGraph)))
            {
                if (bad == 0)
                {
                    firstBad = DeepToString(randomGraph);
                }
                bad++;
            }
        }
        Check(8, bad == 0, "400 seeded random graphs: the search per vertex equals Warshall's algorithm | Bad: "
                + bad + " " + firstBad);

        return failures > 0 ? 1 : 0;
    }
}
