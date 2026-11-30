/*
 * This problem was asked by Twitter.
 *
 * A network consists of nodes labeled 0 to N. You are given a list of edges
 * (a, b, t), describing the time t it takes for a message to be sent from
 * node a to node b. Whenever a node receives a message, it immediately
 * passes the message on to a neighboring node, if possible.
 *
 * Assuming all nodes are connected, determine how long it will take for
 * every node to receive a message that begins at node 0.
 *
 * For example, given N = 5, and the following edges:
 *
 * edges = [
 *     (0, 1, 5),
 *     (0, 2, 3),
 *     (0, 5, 4),
 *     (1, 3, 8),
 *     (2, 3, 1),
 *     (3, 5, 10),
 *     (3, 4, 5)
 * ]
 *
 * You should return 9, because propagating the message from 0 -> 2 -> 3 -> 4
 * will take that much time.
 *
 * (C#: each edge is an int[]{a, b, t}; the list of edges is an int[][].)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_graph_NetworkDelayTime;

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

public static class NetworkDelayTime
{
    private const long INF = long.MaxValue;

    /// <summary>
    /// A node hears the message at the length of the shortest path from node 0, because every node forwards it
    /// immediately along all of its edges (the message travels all routes at once). So run Dijkstra from node 0
    /// and the answer is the largest shortest-path distance: the moment the last node is reached.
    ///
    /// Nodes are labelled 0..n inclusive (n + 1 nodes, as in the prompt, where N = 5 gives nodes 0 to 5).
    /// Edges are directed ({a, b, t}, time t &gt;= 0); parallel edges are fine. Throws
    /// ArgumentException for a bad node label, a negative time, an edge that is not a triple, or if
    /// some node can never receive the message (the prompt promises this does not happen). Distances are longs
    /// (a sum of int times cannot overflow a long for fewer than 2^32 edges on a path).
    ///
    /// Time Complexity: O(E log V)
    /// Space Complexity: O(V + E)
    /// </summary>
    public static long Compute(int n, int[][] edges)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must not be negative");
        }
        List<List<int[]>> adjacency = new List<List<int[]>>();
        for (int i = 0; i <= n; i++)
        {
            adjacency.Add(new List<int[]>());
        }
        foreach (int[] edge in edges)
        {
            if (edge.Length != 3)
            {
                throw new ArgumentException("each edge must be {a, b, t}");
            }
            int a = edge[0];
            int b = edge[1];
            int t = edge[2];
            if (!(0 <= a && a <= n && 0 <= b && b <= n))
            {
                throw new ArgumentException("edge [" + string.Join(", ", edge) + "] uses a node outside 0.." + n);
            }
            if (t < 0)
            {
                throw new ArgumentException("times must not be negative");
            }
            adjacency[a].Add(new int[] { b, t });
        }

        long[] distance = new long[n + 1];
        Array.Fill(distance, INF);
        distance[0] = 0;
        PriorityQueue<long[], long> heap = new PriorityQueue<long[], long>();
        heap.Enqueue(new long[] { 0, 0 }, 0L);
        while (heap.Count > 0)
        {
            long[] top = heap.Dequeue();
            long d = top[0];
            int node = (int)top[1];
            if (d > distance[node])
            {
                continue;
            }
            foreach (int[] next in adjacency[node])
            {
                long candidate = d + next[1];
                if (candidate < distance[next[0]])
                {
                    distance[next[0]] = candidate;
                    heap.Enqueue(new long[] { candidate, next[0] }, candidate);
                }
            }
        }

        long slowest = 0;
        foreach (long dist in distance)
        {
            slowest = Math.Max(slowest, dist);
        }
        if (slowest == INF)
        {
            throw new ArgumentException("some node never receives the message");
        }
        return slowest;
    }

    /// <summary>Independent oracle: relax every edge n times (no heap, no adjacency lists).</summary>
    public static long NetworkDelayTimeBellmanFord(int n, int[][] edges)
    {
        long[] distance = new long[n + 1];
        Array.Fill(distance, INF);
        distance[0] = 0;
        for (int round = 0; round < n; round++)
        {
            foreach (int[] edge in edges)
            {
                if (distance[edge[0]] != INF && distance[edge[0]] + edge[2] < distance[edge[1]])
                {
                    distance[edge[1]] = distance[edge[0]] + edge[2];
                }
            }
        }
        long slowest = 0;
        foreach (long dist in distance)
        {
            slowest = Math.Max(slowest, dist);
        }
        if (slowest == INF)
        {
            throw new ArgumentException("unreachable");
        }
        return slowest;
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

    private static bool Raises(int n, int[][] edges)
    {
        try
        {
            NetworkDelayTime.Compute(n, edges);
            return false;
        }
        catch (ArgumentException)
        {
            return true;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] prompt = new int[][]
        {
            new int[] { 0, 1, 5 }, new int[] { 0, 2, 3 }, new int[] { 0, 5, 4 }, new int[] { 1, 3, 8 },
            new int[] { 2, 3, 1 }, new int[] { 3, 5, 10 }, new int[] { 3, 4, 5 },
        };
        long result = NetworkDelayTime.Compute(5, prompt);
        Check(1, result == 9, "prompt example: 0 -> 2 -> 3 -> 4 | Expected: 9, Got: " + result);

        result = NetworkDelayTime.Compute(0, new int[0][]);
        Check(2, result == 0, "a single node already has the message | Got: " + result);

        result = NetworkDelayTime.Compute(3, new int[][] { new int[] { 0, 1, 2 }, new int[] { 1, 2, 2 }, new int[] { 2, 3, 2 } });
        Check(3, result == 6, "a chain adds up | Got: " + result);

        result = NetworkDelayTime.Compute(2, new int[][] { new int[] { 0, 1, 10 }, new int[] { 0, 1, 3 }, new int[] { 1, 2, 1 } });
        Check(4, result == 4, "parallel edges use the faster one | Got: " + result);

        result = NetworkDelayTime.Compute(2, new int[][] { new int[] { 0, 1, 10 }, new int[] { 0, 2, 1 }, new int[] { 2, 1, 2 } });
        Check(5, result == 3, "a longer route can be faster (0 -> 2 -> 1 = 3 beats 10) | Got: " + result);

        result = NetworkDelayTime.Compute(2, new int[][] { new int[] { 0, 1, 0 }, new int[] { 1, 2, 0 } });
        Check(6, result == 0, "zero-time edges | Got: " + result);

        result = NetworkDelayTime.Compute(1, new int[][] { new int[] { 0, 1, 4 }, new int[] { 1, 0, 100 } });
        Check(7, result == 4, "edges are directed; the return edge is irrelevant | Got: " + result);

        string[] names = { "node 2 unreachable", "edges only point towards node 0", "label outside 0..N", "negative time" };
        int[] ns = { 2, 1, 1, 1 };
        int[][][] badEdges = new int[][][]
        {
            new int[][] { new int[] { 0, 1, 1 } },
            new int[][] { new int[] { 1, 0, 1 } },
            new int[][] { new int[] { 0, 5, 1 } },
            new int[][] { new int[] { 0, 1, -1 } },
        };
        for (int i = 0; i < names.Length; i++)
        {
            Check(8 + i, Raises(ns[i], badEdges[i]), names[i] + " raises ArgumentException");
        }

        JavaRandom rng = new JavaRandom(97);
        int bad = 0;
        int reachable = 0;
        int unreachable = 0;
        for (int round = 0; round < 600; round++)
        {
            int n = rng.NextInt(8);
            int[][] edges = new int[rng.NextInt(15)][];
            for (int i = 0; i < edges.Length; i++)
            {
                edges[i] = new int[] { rng.NextInt(n + 1), rng.NextInt(n + 1), rng.NextInt(10) };
            }
            long[] outcomes = new long[2];
            for (int f = 0; f < 2; f++)
            {
                try
                {
                    outcomes[f] = f == 0 ? NetworkDelayTime.Compute(n, edges) : NetworkDelayTime.NetworkDelayTimeBellmanFord(n, edges);
                }
                catch (ArgumentException)
                {
                    outcomes[f] = -1;
                }
            }
            if (outcomes[0] != -1)
            {
                reachable++;
            }
            else
            {
                unreachable++;
            }
            if (outcomes[0] != outcomes[1])
            {
                bad++;
            }
        }
        Check(12, bad == 0 && reachable > 50 && unreachable > 50,
            "600 seeded random directed graphs match Bellman-Ford, including which are unreachable (" + reachable
                + " reachable, " + unreachable + " not) | Bad: " + bad);

        // Extra: times near the int limit must not overflow when summed along a path.
        long big = NetworkDelayTime.Compute(2, new int[][] { new int[] { 0, 1, int.MaxValue }, new int[] { 1, 2, int.MaxValue } });
        Check(13, big == 2L * int.MaxValue, "path sums beyond int range are exact (long distances) | Got: " + big);

        return failures > 0 ? 1 : 0;
    }
}
