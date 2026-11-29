/*
 * This problem was asked by Dropbox.
 *
 * Given an undirected graph G, check whether it is bipartite. Recall that a
 * graph is bipartite if its vertices can be divided into two independent
 * sets, U and V, such that no edge connects vertices of the same set
 *
 * (In Java the graph is a Map from vertex to a collection of neighbours.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class BipartiteCheck {

    private BipartiteCheck() {
    }

    /**
     * Two-colour the graph with BFS. Colour a start vertex 0, give every neighbour the opposite colour, and fail
     * on an edge whose ends already share a colour, which exposes an odd cycle. Run from every uncoloured vertex
     * so that disconnected graphs are handled; each component is checked on its own. A self-loop joins a vertex
     * to itself and so is never bipartite.
     *
     * <p>{@code graph} is an adjacency list {vertex: neighbours}. An edge may be listed from one end only;
     * vertices that appear only as neighbours are included. The empty graph is bipartite.
     *
     * <p>Time Complexity: O(V + E)
     * <p>Space Complexity: O(V + E)
     */
    public static <V> boolean isBipartite(Map<V, ? extends Collection<V>> graph) {
        Map<V, Set<V>> adjacency = new LinkedHashMap<>();
        for (Map.Entry<V, ? extends Collection<V>> entry : graph.entrySet()) {
            V u = entry.getKey();
            adjacency.computeIfAbsent(u, k -> new LinkedHashSet<>());
            for (V v : entry.getValue()) {
                adjacency.get(u).add(v);
                adjacency.computeIfAbsent(v, k -> new LinkedHashSet<>()).add(u);
            }
        }

        Map<V, Integer> colour = new HashMap<>();
        for (V start : adjacency.keySet()) {
            if (colour.containsKey(start)) {
                continue;
            }
            colour.put(start, 0);
            ArrayDeque<V> queue = new ArrayDeque<>();
            queue.add(start);
            while (!queue.isEmpty()) {
                V u = queue.poll();
                for (V v : adjacency.get(u)) {
                    if (!colour.containsKey(v)) {
                        colour.put(v, 1 - colour.get(u));
                        queue.add(v);
                    } else if (colour.get(v).equals(colour.get(u))) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    /**
     * Independent oracle: try every assignment of the vertices to two sets (a bitmask over the vertices, so at
     * most 62 vertices).
     */
    public static <V> boolean isBipartiteBruteForce(Map<V, ? extends Collection<V>> graph) {
        Set<V> vertexSet = new LinkedHashSet<>(graph.keySet());
        for (Collection<V> neighbours : graph.values()) {
            vertexSet.addAll(neighbours);
        }
        List<V> vertices = new ArrayList<>(vertexSet);
        if (vertices.size() > 62) {
            throw new IllegalArgumentException("the brute force supports at most 62 vertices");
        }
        Map<V, Integer> index = new HashMap<>();
        for (int i = 0; i < vertices.size(); i++) {
            index.put(vertices.get(i), i);
        }
        List<int[]> edges = new ArrayList<>();
        for (Map.Entry<V, ? extends Collection<V>> entry : graph.entrySet()) {
            for (V v : entry.getValue()) {
                edges.add(new int[]{index.get(entry.getKey()), index.get(v)});
            }
        }
        for (long assignment = 0; assignment < (1L << vertices.size()); assignment++) {
            boolean ok = true;
            for (int[] edge : edges) {
                if (((assignment >> edge[0]) & 1) == ((assignment >> edge[1]) & 1)) {
                    ok = false;
                    break;
                }
            }
            if (ok) {
                return true;
            }
        }
        return false;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Builds a graph from rows {vertex, neighbour, neighbour, ...}; a row holding only a vertex has no neighbours. */
    private static Map<Object, List<Object>> graphOf(Object[]... rows) {
        Map<Object, List<Object>> graph = new LinkedHashMap<>();
        for (Object[] row : rows) {
            List<Object> neighbours = new ArrayList<>();
            for (int i = 1; i < row.length; i++) {
                neighbours.add(row[i]);
            }
            graph.put(row[0], neighbours);
        }
        return graph;
    }

    private static Object[] row(Object... values) {
        return values;
    }

    public static void main(String[] args) {
        String[] names = {
            "empty graph", "single vertex", "one edge", "path", "even cycle (square)", "odd cycle (triangle)", "pentagon",
            "tree", "complete bipartite K2,3", "disconnected: square plus triangle", "disconnected, both bipartite",
            "self-loop", "edge listed from both ends", "odd cycle only found from the far end",
        };
        List<Map<Object, List<Object>>> graphs = List.of(
            graphOf(),
            graphOf(row(1)),
            graphOf(row(1, 2)),
            graphOf(row(1, 2), row(2, 3), row(3, 4)),
            graphOf(row(1, 2), row(2, 3), row(3, 4), row(4, 1)),
            graphOf(row(1, 2), row(2, 3), row(3, 1)),
            graphOf(row(1, 2), row(2, 3), row(3, 4), row(4, 5), row(5, 1)),
            graphOf(row(1, 2, 3), row(2, 4, 5), row(3, 6)),
            graphOf(row("a", 1, 2, 3), row("b", 1, 2, 3)),
            graphOf(row(1, 2), row(2, 3), row(3, 4), row(4, 1), row(5, 6), row(6, 7), row(7, 5)),
            graphOf(row(1, 2), row(3, 4)),
            graphOf(row(1, 1)),
            graphOf(row(1, 2), row(2, 1)),
            graphOf(row(1), row(2, 3), row(3, 4), row(4, 2)));
        boolean[] expected = {true, true, true, true, true, false, false, true, true, false, true, false, true, false};

        int number = 0;
        for (int i = 0; i < names.length; i++) {
            number++;
            boolean result = isBipartite(graphs.get(i));
            check(number, result == expected[i], names[i] + " | Expected: " + expected[i] + ", Got: " + result);
        }

        number++;
        Random rng = new Random(33);
        int bad = 0;
        boolean sawTrue = false;
        boolean sawFalse = false;
        for (int round = 0; round < 400; round++) {
            int n = rng.nextInt(8);
            Map<Integer, List<Integer>> graph = new LinkedHashMap<>();
            for (int v = 0; v < n; v++) {
                graph.put(v, new ArrayList<>());
            }
            for (int u = 0; u < n; u++) {
                for (int v = u; v < n; v++) {
                    if (rng.nextDouble() < 0.25) {
                        graph.get(u).add(v);
                    }
                }
            }
            boolean result = isBipartite(graph);
            sawTrue |= result;
            sawFalse |= !result;
            if (result != isBipartiteBruteForce(graph)) {
                bad++;
            }
        }
        boolean ok = bad == 0 && sawTrue && sawFalse;
        check(number, ok, "400 seeded random graphs match the two-set brute force (both outcomes occur) | Bad: " + bad);

        // Extra: a long path (BFS is iterative, so no deep recursion) and the same path closed into an odd cycle.
        number++;
        Map<Integer, List<Integer>> path = new LinkedHashMap<>();
        for (int v = 0; v < 200_000; v++) {
            path.put(v, new ArrayList<>(List.of(v + 1)));
        }
        boolean pathOk = isBipartite(path);
        path.get(199_999).set(0, 0);             // close 0 - 1 - ... - 199999 - 0: 200000 vertices, an even cycle
        boolean evenCycle = isBipartite(path);
        path.get(199_999).set(0, 1);             // 1 - ... - 199999 - 1: 199999 vertices, an odd cycle
        boolean oddCycle = isBipartite(path);
        check(number, pathOk && evenCycle && !oddCycle, "200000-vertex path / even cycle are bipartite, odd cycle is not");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
