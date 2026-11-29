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
 * (In Java the edge list is an int[][] of {i, j} pairs and the result is an Integer, null meaning infinite.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Objects;

public final class LongestValuePath {

    private LongestValuePath() {
    }

    /**
     * If the graph has any cycle reachable in a path, the path can loop around it forever, driving the value to
     * infinity -- detect that via Kahn's topological sort (in-degree counted per edge occurrence, since multi-edges
     * are allowed): if topological order can't include every node, a cycle exists, so return null.
     *
     * <p>Otherwise, process nodes in topological order with a DP table {@code dp[node][letter]} = the maximum count
     * of {@code letter} along any path ending at {@code node}. Every node starts with a floor of 1 for its own
     * letter (the trivial length-1 path). Each outgoing edge u -> v merges <em>all 26</em> of u's letter counts
     * into v, not just the one matching v's own letter -- every other letter's running count must also carry
     * forward unchanged, since a later node further down the path could match any of them. Only the component
     * matching v's own letter gets the extra +1 for visiting v. The answer is the max single count over every
     * node/letter pair.
     *
     * <p>Letters must be 'A'..'Z'; edge endpoints must be valid node indexes.
     *
     * <p>Time Complexity: O((n + m) * 26)
     * <p>Space Complexity: O(n * 26)
     */
    public static Integer largestValuePath(String letters, int[][] edges) {
        int n = letters.length();
        List<List<Integer>> adjacency = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            adjacency.add(new ArrayList<>());
        }
        int[] inDegree = new int[n];
        for (int[] edge : edges) {
            adjacency.get(edge[0]).add(edge[1]);
            inDegree[edge[1]]++;
        }

        int[][] dp = new int[n][26];
        for (int node = 0; node < n; node++) {
            dp[node][letters.charAt(node) - 'A'] = 1;
        }

        ArrayDeque<Integer> queue = new ArrayDeque<>();
        for (int node = 0; node < n; node++) {
            if (inDegree[node] == 0) {
                queue.add(node);
            }
        }
        int visitedCount = 0;
        int best = 0;

        while (!queue.isEmpty()) {
            int node = queue.poll();
            visitedCount++;
            for (int count : dp[node]) {
                best = Math.max(best, count);
            }

            for (int neighbor : adjacency.get(node)) {
                int neighborLetterIndex = letters.charAt(neighbor) - 'A';
                for (int letterIndex = 0; letterIndex < 26; letterIndex++) {
                    int bonus = letterIndex == neighborLetterIndex ? 1 : 0;
                    int candidate = dp[node][letterIndex] + bonus;
                    if (candidate > dp[neighbor][letterIndex]) {
                        dp[neighbor][letterIndex] = candidate;
                    }
                }
                inDegree[neighbor]--;
                if (inDegree[neighbor] == 0) {
                    queue.add(neighbor);
                }
            }
        }

        if (visitedCount != n) {
            return null;   // a cycle exists -- value is unbounded
        }
        return best;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        String[] lettersList = {"ABACA", "A", "A",
            // Multi-edge between 0 and 1, then 1->2. The duplicate (0,1) edge contributes nothing extra to the
            // *answer* (path value is still 2, from "AAB"'s two A's) but it does need to decrement inDegree[1]
            // exactly as many times as it was counted when building inDegree -- an implementation that de-dupes
            // the adjacency list while still counting in-degree per raw edge occurrence (or vice versa) returns
            // null here instead of 2.
            "AAB", "AAB"};
        int[][][] edgeLists = {
            {{0, 1}, {0, 2}, {2, 3}, {3, 4}},
            {{0, 0}},                                  // self-edge -> infinite loop
            {},                                        // single isolated node
            {{0, 1}, {0, 1}, {1, 2}},
            {{0, 1}, {1, 2}, {2, 0}},                  // 3-cycle -> infinite loop
        };
        Integer[] expecteds = {3, null, 1, 2, null};
        for (int i = 0; i < lettersList.length; i++) {
            Integer result = largestValuePath(lettersList[i], edgeLists[i]);
            check(i + 1, Objects.equals(result, expecteds[i]), "letters=\"" + lettersList[i] + "\", edges="
                    + Arrays.deepToString(edgeLists[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
