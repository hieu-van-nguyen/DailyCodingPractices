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

import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Deque;

public final class TransitiveClosure {

    private TransitiveClosure() {
    }

    /**
     * Search from every vertex. graph[i] lists the vertices that vertex i has a (directed) edge to; a
     * breadth-first search from i marks everything reachable from it, and that set is row i of the matrix. Every
     * vertex reaches itself (the prompt's matrix has 1s on the diagonal, whether or not the adjacency list
     * mentions a self-loop), so the closure is the reflexive-transitive one. Neighbour indices outside 0..n-1
     * raise {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(V * (V + E))
     * <p>Space Complexity: O(V^2) for the matrix
     */
    public static int[][] transitiveClosure(int[][] graph) {
        int n = graph.length;
        for (int[] neighbours : graph) {
            for (int v : neighbours) {
                if (v < 0 || v >= n) {
                    throw new IllegalArgumentException("vertex " + v + " is outside 0.." + (n - 1));
                }
            }
        }

        int[][] closure = new int[n][];
        for (int start = 0; start < n; start++) {
            int[] seen = new int[n];
            seen[start] = 1;
            Deque<Integer> queue = new ArrayDeque<>();
            queue.add(start);
            while (!queue.isEmpty()) {
                int u = queue.poll();
                for (int v : graph[u]) {
                    if (seen[v] == 0) {
                        seen[v] = 1;
                        queue.add(v);
                    }
                }
            }
            closure[start] = seen;
        }
        return closure;
    }

    /**
     * Independent method (Warshall's algorithm): allow one more vertex k at a time as an intermediate stop, so
     * reach[i][j] becomes true if i reaches k and k reaches j.
     *
     * <p>Time Complexity: O(V^3)
     * <p>Space Complexity: O(V^2)
     */
    public static int[][] transitiveClosureWarshall(int[][] graph) {
        int n = graph.length;
        int[][] reach = new int[n][n];
        for (int i = 0; i < n; i++) {
            reach[i][i] = 1;
        }
        for (int u = 0; u < n; u++) {
            for (int v : graph[u]) {
                reach[u][v] = 1;
            }
        }
        for (int k = 0; k < n; k++) {
            for (int i = 0; i < n; i++) {
                if (reach[i][k] != 0) {
                    for (int j = 0; j < n; j++) {
                        if (reach[k][j] != 0) {
                            reach[i][j] = 1;
                        }
                    }
                }
            }
        }
        return reach;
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
        int[][] graph = {{0, 1, 3}, {1, 2}, {2}, {3}};
        int[][] expected = {{1, 1, 1, 1},
                            {0, 1, 1, 0},
                            {0, 0, 1, 0},
                            {0, 0, 0, 1}};
        int[][] result = transitiveClosure(graph);
        check(1, Arrays.deepEquals(result, expected), "prompt example | Got: " + Arrays.deepToString(result));

        check(2, Arrays.deepEquals(transitiveClosure(new int[0][]), new int[0][]), "empty graph");
        check(3, Arrays.deepEquals(transitiveClosure(new int[][]{{}}), new int[][]{{1}}),
                "one vertex reaches itself");

        result = transitiveClosure(new int[][]{{1}, {2}, {3}, {}});
        expected = new int[][]{{1, 1, 1, 1}, {0, 1, 1, 1}, {0, 0, 1, 1}, {0, 0, 0, 1}};
        check(4, Arrays.deepEquals(result, expected),
                "a path 0 -> 1 -> 2 -> 3 reaches forward only | Got: " + Arrays.deepToString(result));

        result = transitiveClosure(new int[][]{{1}, {2}, {0}});
        check(5, Arrays.deepEquals(result, new int[][]{{1, 1, 1}, {1, 1, 1}, {1, 1, 1}}),
                "a cycle makes everything reach everything | Got: " + Arrays.deepToString(result));

        result = transitiveClosure(new int[][]{{1}, {0}, {3}, {2}});
        expected = new int[][]{{1, 1, 0, 0}, {1, 1, 0, 0}, {0, 0, 1, 1}, {0, 0, 1, 1}};
        check(6, Arrays.deepEquals(result, expected),
                "two separate components | Got: " + Arrays.deepToString(result));

        boolean raised = false;
        try {
            transitiveClosure(new int[][]{{1}, {5}});
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(7, raised, "neighbour out of range raises IllegalArgumentException");

        java.util.Random rng = new java.util.Random(74);
        int bad = 0;
        String firstBad = "";
        for (int round = 0; round < 400; round++) {
            int n = rng.nextInt(9);
            int[][] random = new int[n][];
            for (int i = 0; i < n; i++) {
                random[i] = new int[rng.nextInt(3)];
                for (int j = 0; j < random[i].length; j++) {
                    random[i][j] = rng.nextInt(n);
                }
            }
            if (!Arrays.deepEquals(transitiveClosure(random), transitiveClosureWarshall(random))) {
                if (bad == 0) {
                    firstBad = Arrays.deepToString(random);
                }
                bad++;
            }
        }
        check(8, bad == 0, "400 seeded random graphs: the search per vertex equals Warshall's algorithm | Bad: "
                + bad + " " + firstBad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
