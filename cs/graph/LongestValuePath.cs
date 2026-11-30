/*
 * This problem was asked by Google.
 *
 * In a directed graph, each node is assigned an uppercase letter. We define
 * a path's value as the number of most frequently-occurring letter along
 * that path. For example, if a path in the graph goes through "ABACA", the
 * value of the path is 3, since there are 3 occurrences of 'A' on the
 * path.
 *
 * Given a graph with n nodes and m directed edges, return the largest
 * value path of the graph. If the largest value is infinite, then return
 * null.
 *
 * The graph is represented with a string and an edge list. The i-th
 * character represents the uppercase letter of the i-th node. Each tuple
 * in the edge list (i, j) means there is a directed edge from the i-th
 * node to the j-th node. Self-edges are possible, as well as multi-edges.
 *
 * For example, the following input graph:
 *
 * ABACA
 * [(0, 1),
 *  (0, 2),
 *  (2, 3),
 *  (3, 4)]
 *
 * Would have maximum value 3 using the path of vertices [0, 2, 3, 4],
 * (A, A, C, A).
 *
 * The following input graph:
 *
 * A
 * [(0, 0)]
 *
 * Should return null, since we have an infinite loop.
 *
 * (In C# the edge list is an int[][] of {i, j} pairs and the result is an int?, null meaning infinite.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_LongestValuePath;

public static class LongestValuePath
{
    /// <summary>
    /// If the graph has any cycle reachable in a path, the path can loop around it forever, driving the value to
    /// infinity -- detect that via Kahn's topological sort (in-degree counted per edge occurrence, since multi-edges
    /// are allowed): if topological order can't include every node, a cycle exists, so return null.
    ///
    /// Otherwise, process nodes in topological order with a DP table dp[node][letter] = the maximum count
    /// of letter along any path ending at node. Every node starts with a floor of 1 for its own
    /// letter (the trivial length-1 path). Each outgoing edge u -> v merges ALL 26 of u's letter counts
    /// into v, not just the one matching v's own letter -- every other letter's running count must also carry
    /// forward unchanged, since a later node further down the path could match any of them. Only the component
    /// matching v's own letter gets the extra +1 for visiting v. The answer is the max single count over every
    /// node/letter pair.
    ///
    /// Letters must be 'A'..'Z'; edge endpoints must be valid node indexes.
    ///
    /// Time Complexity: O((n + m) * 26)
    /// Space Complexity: O(n * 26)
    /// </summary>
    public static int? LargestValuePath(string letters, int[][] edges)
    {
        int n = letters.Length;
        List<List<int>> adjacency = new List<List<int>>();
        for (int i = 0; i < n; i++)
        {
            adjacency.Add(new List<int>());
        }
        int[] inDegree = new int[n];
        foreach (int[] edge in edges)
        {
            adjacency[edge[0]].Add(edge[1]);
            inDegree[edge[1]]++;
        }

        int[][] dp = new int[n][];
        for (int node = 0; node < n; node++)
        {
            dp[node] = new int[26];
            dp[node][letters[node] - 'A'] = 1;
        }

        Queue<int> queue = new Queue<int>();
        for (int node = 0; node < n; node++)
        {
            if (inDegree[node] == 0)
            {
                queue.Enqueue(node);
            }
        }
        int visitedCount = 0;
        int best = 0;

        while (queue.Count > 0)
        {
            int node = queue.Dequeue();
            visitedCount++;
            foreach (int count in dp[node])
            {
                best = Math.Max(best, count);
            }

            foreach (int neighbor in adjacency[node])
            {
                int neighborLetterIndex = letters[neighbor] - 'A';
                for (int letterIndex = 0; letterIndex < 26; letterIndex++)
                {
                    int bonus = letterIndex == neighborLetterIndex ? 1 : 0;
                    int candidate = dp[node][letterIndex] + bonus;
                    if (candidate > dp[neighbor][letterIndex])
                    {
                        dp[neighbor][letterIndex] = candidate;
                    }
                }
                inDegree[neighbor]--;
                if (inDegree[neighbor] == 0)
                {
                    queue.Enqueue(neighbor);
                }
            }
        }

        if (visitedCount != n)
        {
            return null;   // a cycle exists -- value is unbounded
        }
        return best;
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

    /// <summary>Java Arrays.deepToString for a 2D int array.</summary>
    private static string DeepToString(int[][] grid)
    {
        return "[" + string.Join(", ", grid.Select(row => "[" + string.Join(", ", row) + "]")) + "]";
    }

    /// <summary>Java Integer.toString / "null" for a missing value.</summary>
    private static string Show(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] lettersList = { "ABACA", "A", "A",
            // Multi-edge between 0 and 1, then 1->2. The duplicate (0,1) edge contributes nothing extra to the
            // *answer* (path value is still 2, from "AAB"'s two A's) but it does need to decrement inDegree[1]
            // exactly as many times as it was counted when building inDegree -- an implementation that de-dupes
            // the adjacency list while still counting in-degree per raw edge occurrence (or vice versa) returns
            // null here instead of 2.
            "AAB", "AAB" };
        int[][][] edgeLists = new int[][][]
        {
            new int[][] { new[] { 0, 1 }, new[] { 0, 2 }, new[] { 2, 3 }, new[] { 3, 4 } },
            new int[][] { new[] { 0, 0 } },                                    // self-edge -> infinite loop
            new int[][] { },                                                   // single isolated node
            new int[][] { new[] { 0, 1 }, new[] { 0, 1 }, new[] { 1, 2 } },
            new int[][] { new[] { 0, 1 }, new[] { 1, 2 }, new[] { 2, 0 } },    // 3-cycle -> infinite loop
        };
        int?[] expecteds = { 3, null, 1, 2, null };
        for (int i = 0; i < lettersList.Length; i++)
        {
            int? result = LongestValuePath.LargestValuePath(lettersList[i], edgeLists[i]);
            Check(i + 1, result == expecteds[i], "letters=\"" + lettersList[i] + "\", edges="
                    + DeepToString(edgeLists[i]) + " | Expected: " + Show(expecteds[i]) + ", Got: " + Show(result));
        }

        return failures > 0 ? 1 : 0;
    }
}
