/*
 * This problem was asked by Mozilla.
 *
 * A bridge in a connected (undirected) graph is an edge that, if removed,
 * causes the graph to become disconnected. Find all the bridges in a graph
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class FindBridges {

    private FindBridges() {
    }

    /** An undirected edge between two vertices (Python: a (u, v) tuple). */
    public record Edge<V extends Comparable<V>>(V u, V v) implements Comparable<Edge<V>> {
        /** The same edge written as (smaller, larger). */
        public Edge<V> ordered() {
            return u.compareTo(v) <= 0 ? this : new Edge<>(v, u);
        }

        @Override
        public int compareTo(Edge<V> other) {
            int byFirst = u.compareTo(other.u);
            return byFirst != 0 ? byFirst : v.compareTo(other.v);
        }

        @Override
        public String toString() {
            return "(" + u + ", " + v + ")";
        }
    }

    /**
     * Tarjan's bridge-finding algorithm with a depth-first search that records, for every vertex v, its
     * discovery time and {@code low[v]}: the earliest discovery time reachable from v's subtree using tree edges
     * and at most one back edge. A tree edge (parent, v) is a bridge exactly when low[v] &gt; discovery[parent],
     * i.e. nothing in v's subtree can reach parent or above except through that edge. Edges are tracked by
     * their position in the input, so two parallel edges between the same pair are correctly not bridges (the
     * second one is a way around the first), and self-loops are ignored. The DFS uses an explicit stack, so
     * long paths cannot overflow the call stack.
     *
     * <p>{@code edges} is a list of undirected edges. The graph need not be connected: bridges are reported for
     * every component. The result is a sorted list of edges written (smaller, larger).
     *
     * <p>Time Complexity: O(V + E)
     * <p>Space Complexity: O(V + E)
     */
    public static <V extends Comparable<V>> List<Edge<V>> findBridges(List<Edge<V>> edges) {
        Map<V, Integer> id = new LinkedHashMap<>();
        List<V> names = new ArrayList<>();
        List<List<int[]>> adjacency = new ArrayList<>();      // per vertex: {neighbour, edge index}
        for (int index = 0; index < edges.size(); index++) {
            Edge<V> edge = edges.get(index);
            int u = vertexId(edge.u(), id, names, adjacency);
            int v = vertexId(edge.v(), id, names, adjacency);
            if (u != v) {
                adjacency.get(u).add(new int[]{v, index});
                adjacency.get(v).add(new int[]{u, index});
            }
        }

        int n = names.size();
        int[] discovery = new int[n];
        int[] low = new int[n];
        Arrays.fill(discovery, -1);
        List<Edge<V>> bridges = new ArrayList<>();
        int clock = 0;

        int[] stackVertex = new int[n];
        int[] stackArrivalEdge = new int[n];
        int[] stackPosition = new int[n];                   // next neighbour to look at (the "iterator")

        for (int root = 0; root < n; root++) {
            if (discovery[root] != -1) {
                continue;
            }
            discovery[root] = low[root] = clock++;
            int top = 0;
            stackVertex[0] = root;
            stackArrivalEdge[0] = -1;
            stackPosition[0] = 0;
            top = 1;
            while (top > 0) {
                int vertex = stackVertex[top - 1];
                int arrivalEdge = stackArrivalEdge[top - 1];
                List<int[]> neighbours = adjacency.get(vertex);
                boolean advanced = false;
                while (stackPosition[top - 1] < neighbours.size()) {
                    int[] entry = neighbours.get(stackPosition[top - 1]++);
                    int neighbour = entry[0];
                    int edgeIndex = entry[1];
                    if (edgeIndex == arrivalEdge) {
                        continue;
                    }
                    if (discovery[neighbour] != -1) {
                        low[vertex] = Math.min(low[vertex], discovery[neighbour]);      // a back edge
                    } else {
                        discovery[neighbour] = low[neighbour] = clock++;
                        stackVertex[top] = neighbour;
                        stackArrivalEdge[top] = edgeIndex;
                        stackPosition[top] = 0;
                        top++;
                        advanced = true;
                        break;
                    }
                }
                if (advanced) {
                    continue;
                }
                top--;
                if (top > 0) {
                    int parent = stackVertex[top - 1];
                    low[parent] = Math.min(low[parent], low[vertex]);
                    if (low[vertex] > discovery[parent]) {
                        bridges.add(new Edge<>(names.get(parent), names.get(vertex)).ordered());
                    }
                }
            }
        }
        Collections.sort(bridges);
        return bridges;
    }

    private static <V> int vertexId(V vertex, Map<V, Integer> id, List<V> names, List<List<int[]>> adjacency) {
        Integer existing = id.get(vertex);
        if (existing != null) {
            return existing;
        }
        int created = names.size();
        id.put(vertex, created);
        names.add(vertex);
        adjacency.add(new ArrayList<>());
        return created;
    }

    /** Number of connected components over the vertices of {@code all}, using only the edges of {@code used}. */
    private static <V extends Comparable<V>> int components(List<Edge<V>> all, List<Edge<V>> used) {
        Map<V, Integer> index = new HashMap<>();
        for (Edge<V> edge : all) {
            index.putIfAbsent(edge.u(), index.size());
            index.putIfAbsent(edge.v(), index.size());
        }
        int[] parent = new int[index.size()];
        for (int i = 0; i < parent.length; i++) {
            parent[i] = i;
        }
        for (Edge<V> edge : used) {
            parent[find(parent, index.get(edge.u()))] = find(parent, index.get(edge.v()));
        }
        int count = 0;
        for (int i = 0; i < parent.length; i++) {
            if (find(parent, i) == i) {
                count++;
            }
        }
        return count;
    }

    private static int find(int[] parent, int v) {
        while (parent[v] != v) {
            parent[v] = parent[parent[v]];
            v = parent[v];
        }
        return v;
    }

    /** Independent oracle: an edge is a bridge if deleting it increases the number of connected components. */
    public static <V extends Comparable<V>> List<Edge<V>> findBridgesByRemoval(List<Edge<V>> edges) {
        int base = components(edges, edges);
        List<Edge<V>> result = new ArrayList<>();
        for (int i = 0; i < edges.size(); i++) {
            Edge<V> edge = edges.get(i);
            if (edge.u().equals(edge.v())) {
                continue;
            }
            List<Edge<V>> without = new ArrayList<>(edges.subList(0, i));
            without.addAll(edges.subList(i + 1, edges.size()));
            if (components(edges, without) > base) {
                result.add(edge.ordered());
            }
        }
        Collections.sort(result);
        return result;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** edges(1, 2, 2, 3) is the edge list [(1, 2), (2, 3)]. */
    @SafeVarargs
    private static <V extends Comparable<V>> List<Edge<V>> edges(V... endpoints) {
        List<Edge<V>> result = new ArrayList<>();
        for (int i = 0; i + 1 < endpoints.length; i += 2) {
            result.add(new Edge<>(endpoints[i], endpoints[i + 1]));
        }
        return result;
    }

    private static void runCase(int number, String name, List<Edge<Integer>> edges, List<Edge<Integer>> expected) {
        List<Edge<Integer>> result = findBridges(edges);
        check(number, result.equals(expected), name + " | Expected: " + expected + ", Got: " + result);
    }

    public static void main(String[] args) {
        List<Edge<String>> pathLetters = edges("A", "B", "B", "C");
        List<Edge<String>> letterResult = findBridges(pathLetters);
        check(1, letterResult.equals(pathLetters), "path A-B-C: every edge is a bridge | Expected: " + pathLetters
                + ", Got: " + letterResult);
        runCase(2, "triangle: no bridges", edges(1, 2, 2, 3, 3, 1), edges());
        runCase(3, "triangle with a tail", edges(1, 2, 2, 3, 3, 1, 3, 4), edges(3, 4));
        runCase(4, "two triangles joined by one edge", edges(1, 2, 2, 3, 3, 1, 3, 4, 4, 5, 5, 6, 6, 4), edges(3, 4));
        runCase(5, "a tree: all edges", edges(1, 2, 1, 3, 3, 4, 3, 5), edges(1, 2, 1, 3, 3, 4, 3, 5));
        runCase(6, "parallel edges are not bridges", edges(1, 2, 1, 2, 2, 3), edges(2, 3));
        runCase(7, "self-loops are ignored", edges(1, 1, 1, 2), edges(1, 2));
        runCase(8, "empty graph", edges(), edges());
        runCase(9, "two components", edges(1, 2, 3, 4, 4, 5, 5, 3), edges(1, 2));
        runCase(10, "square with a diagonal: none", edges(1, 2, 2, 3, 3, 4, 4, 1, 1, 3), edges());

        int number = 10;
        number++;
        List<Edge<Integer>> path = new ArrayList<>();
        for (int i = 0; i < 5000; i++) {
            path.add(new Edge<>(i, i + 1));
        }
        check(number, findBridges(path).equals(path), "a 5000-edge path is handled without recursion");

        number++;
        Random rng = new Random(92);
        List<List<Edge<Integer>>> bad = new ArrayList<>();
        int withBridges = 0;
        int without = 0;
        for (int round = 0; round < 500; round++) {
            int n = 1 + rng.nextInt(8);
            List<Edge<Integer>> graph = new ArrayList<>();
            int count = rng.nextInt(13);
            for (int i = 0; i < count; i++) {
                graph.add(new Edge<>(rng.nextInt(n), rng.nextInt(n)));
            }
            List<Edge<Integer>> result = findBridges(graph);
            if (result.isEmpty()) {
                without++;
            } else {
                withBridges++;
            }
            if (!result.equals(findBridgesByRemoval(graph))) {
                bad.add(graph);
            }
        }
        boolean ok = bad.isEmpty() && withBridges > 50 && without > 50;
        check(number, ok, "500 seeded random multigraphs match 'remove each edge and count components' (" + withBridges
                + " with bridges, " + without + " without) | Bad: " + (bad.isEmpty() ? "[]" : bad.get(0)));

        number++;
        List<Edge<Integer>> reversed = edges(2, 1, 3, 2);
        check(number, findBridges(reversed).equals(edges(1, 2, 2, 3)),
                "edges given as (larger, smaller) are reported as (smaller, larger)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
