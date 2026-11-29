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

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

public final class MinimallyConnected {

    private MinimallyConnected() {
    }

    /** Distinct undirected edges (as sets of one or two vertices) and the full vertex set of an adjacency list. */
    private static final class EdgeSet<V> {
        final Set<V> vertices = new HashSet<>();
        final Set<Set<V>> edges = new HashSet<>();
    }

    private static <V> EdgeSet<V> edgeSet(Map<V, ? extends Collection<V>> graph) {
        EdgeSet<V> result = new EdgeSet<>();
        result.vertices.addAll(graph.keySet());
        for (Map.Entry<V, ? extends Collection<V>> entry : graph.entrySet()) {
            for (V v : entry.getValue()) {
                result.vertices.add(v);
                Set<V> edge = new HashSet<>();
                edge.add(entry.getKey());
                edge.add(v);
                result.edges.add(edge);
            }
        }
        return result;
    }

    private static <V> boolean isConnected(Set<V> vertices, Set<Set<V>> edges) {
        if (vertices.isEmpty()) {
            return false;
        }
        Map<V, List<V>> adjacency = new HashMap<>();
        for (V v : vertices) {
            adjacency.put(v, new ArrayList<>());
        }
        for (Set<V> edge : edges) {
            List<V> ends = new ArrayList<>(edge);
            V u = ends.get(0);
            V v = ends.size() == 1 ? ends.get(0) : ends.get(1);
            adjacency.get(u).add(v);
            adjacency.get(v).add(u);
        }

        V start = vertices.iterator().next();
        Set<V> seen = new HashSet<>();
        seen.add(start);
        ArrayDeque<V> stack = new ArrayDeque<>();
        stack.push(start);
        while (!stack.isEmpty()) {
            for (V neighbour : adjacency.get(stack.pop())) {
                if (seen.add(neighbour)) {
                    stack.push(neighbour);
                }
            }
        }
        return seen.size() == vertices.size();
    }

    /**
     * A connected graph on n vertices has at least n - 1 edges, and it is minimally connected exactly when it has
     * exactly n - 1, i.e. when it is a tree: with any extra edge there is a cycle, and an edge on a cycle can be
     * removed without disconnecting anything; with exactly n - 1 every edge is a bridge. So: count distinct edges,
     * require n - 1, then check connectivity with an iterative DFS.
     *
     * <p>{@code graph} is an adjacency list {vertex: neighbours} of an undirected graph (listing an edge from either
     * end or both is fine; duplicates are collapsed). A self-loop is an extra edge, so it makes the graph not
     * minimally connected. A graph with no vertices is treated as not connected.
     *
     * <p>Time Complexity: O(V + E)
     * <p>Space Complexity: O(V + E)
     */
    public static <V> boolean isMinimallyConnected(Map<V, ? extends Collection<V>> graph) {
        EdgeSet<V> es = edgeSet(graph);
        if (es.edges.size() != es.vertices.size() - 1) {
            return false;
        }
        return isConnected(es.vertices, es.edges);
    }

    /** The same check for a symmetric 0/1 adjacency matrix. */
    public static boolean isMinimallyConnectedMatrix(int[][] matrix) {
        Map<Integer, List<Integer>> graph = new LinkedHashMap<>();
        for (int i = 0; i < matrix.length; i++) {
            List<Integer> neighbours = new ArrayList<>();
            for (int j = 0; j < matrix[i].length; j++) {
                if (matrix[i][j] != 0) {
                    neighbours.add(j);
                }
            }
            graph.put(i, neighbours);
        }
        return isMinimallyConnected(graph);
    }

    /** Oracle straight from the definition: connected, and removing any single edge disconnects it. */
    public static <V> boolean isMinimallyConnectedByDefinition(Map<V, ? extends Collection<V>> graph) {
        EdgeSet<V> es = edgeSet(graph);
        if (!isConnected(es.vertices, es.edges)) {
            return false;
        }
        for (Set<V> edge : es.edges) {
            Set<Set<V>> without = new HashSet<>(es.edges);
            without.remove(edge);
            if (isConnected(es.vertices, without)) {
                return false;
            }
        }
        return true;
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
        List<String> names = new ArrayList<>();
        List<Map<?, ? extends Collection<?>>> graphs = new ArrayList<>();
        List<Boolean> expecteds = new ArrayList<>();

        names.add("binary tree");
        graphs.add(mapOf(1, List.of(2, 3), 2, List.of(4, 5), 3, List.of(), 4, List.of(), 5, List.of()));
        expecteds.add(true);
        names.add("path");
        graphs.add(mapOf("a", List.of("b"), "b", List.of("c")));
        expecteds.add(true);
        names.add("triangle (cycle)");
        graphs.add(mapOf(1, List.of(2, 3), 2, List.of(3)));
        expecteds.add(false);
        names.add("disconnected");
        graphs.add(mapOf(1, List.of(2), 3, List.of(4)));
        expecteds.add(false);
        names.add("single vertex");
        graphs.add(mapOf(1, List.of()));
        expecteds.add(true);
        names.add("two isolated vertices");
        graphs.add(mapOf(1, List.of(), 2, List.of()));
        expecteds.add(false);
        names.add("empty graph");
        graphs.add(mapOf());
        expecteds.add(false);
        names.add("cycle plus a tail");
        graphs.add(mapOf(1, List.of(2), 2, List.of(3), 3, List.of(1, 4)));
        expecteds.add(false);
        names.add("edge listed from both ends");
        graphs.add(mapOf(1, List.of(2), 2, List.of(1)));
        expecteds.add(true);
        names.add("self-loop on a single vertex");
        graphs.add(mapOf(1, List.of(1)));
        expecteds.add(false);
        names.add("connected with a cycle but n-1 edges is impossible; 4-cycle");
        graphs.add(mapOf(1, List.of(2), 2, List.of(3), 3, List.of(4), 4, List.of(1)));
        expecteds.add(false);

        for (int i = 0; i < names.size(); i++) {
            boolean result = isMinimallyConnectedRaw(graphs.get(i));
            check(i + 1, result == expecteds.get(i), names.get(i) + " | Expected: " + expecteds.get(i) + ", Got: " + result);
        }

        int testNumber = names.size() + 1;
        int[][] matrixTree = {{0, 1, 0}, {1, 0, 1}, {0, 1, 0}};
        int[][] matrixCycle = {{0, 1, 1}, {1, 0, 1}, {1, 1, 0}};
        check(testNumber, isMinimallyConnectedMatrix(matrixTree) && !isMinimallyConnectedMatrix(matrixCycle),
                "adjacency matrix: path is minimal, triangle is not");

        testNumber++;
        java.util.Random rng = new java.util.Random(5);
        List<Map<Integer, List<Integer>>> disagreements = new ArrayList<>();
        Set<Boolean> seen = new TreeSet<>();
        for (int round = 0; round < 600; round++) {
            int n = 1 + rng.nextInt(6);
            Map<Integer, List<Integer>> graph = new LinkedHashMap<>();
            for (int v = 0; v < n; v++) {
                graph.put(v, new ArrayList<>());
            }
            for (int u = 0; u < n; u++) {
                for (int v = u + 1; v < n; v++) {
                    if (rng.nextDouble() < 0.35) {
                        graph.get(u).add(v);
                    }
                }
            }
            boolean fast = isMinimallyConnected(graph);
            seen.add(fast);
            if (fast != isMinimallyConnectedByDefinition(graph)) {
                disagreements.add(graph);
            }
        }
        check(testNumber, disagreements.isEmpty() && seen.size() == 2, "600 seeded random graphs match the "
                + "remove-any-edge definition (both outcomes occur) | Bad: "
                + disagreements.subList(0, Math.min(2, disagreements.size())) + ", outcomes: " + seen);

        if (failures > 0) {
            System.exit(1);
        }
    }

    /** Builds a heterogeneous-looking fixture map from alternating key / neighbour-list arguments. */
    private static Map<Object, Collection<Object>> mapOf(Object... pairs) {
        Map<Object, Collection<Object>> m = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            @SuppressWarnings("unchecked")
            Collection<Object> neighbours = (Collection<Object>) pairs[i + 1];
            m.put(pairs[i], neighbours);
        }
        return m;
    }

    @SuppressWarnings("unchecked")
    private static boolean isMinimallyConnectedRaw(Map<?, ? extends Collection<?>> graph) {
        return isMinimallyConnected((Map<Object, Collection<Object>>) graph);
    }
}
