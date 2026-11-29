/*
 * This problem was asked by Pandora.
 *
 * Given an undirected graph, determine if it contains a cycle.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class UndirectedCycleDetection {

    private UndirectedCycleDetection() {
    }

    /** An undirected edge between two vertices (u == v is a self-loop). */
    public record Edge<V>(V u, V v) {
    }

    private record Arc<V>(V to, int edgeIndex) {
    }

    private record Visit<V>(V vertex, int arrivalEdge) {
    }

    /**
     * Iterative depth-first search over an edge list. Walking from a vertex, any edge that leads to an
     * already-visited vertex, other than the very edge we arrived by, closes a cycle. Edges are identified by
     * their position in the list rather than by their endpoints, so that
     * <ul>
     * <li>two parallel edges between the same vertices ARE a cycle (the second is a different edge from the one
     * arrived by), and</li>
     * <li>a self-loop (u, u) IS a cycle.</li>
     * </ul>
     * Each connected component is searched separately.
     *
     * <p>(The graph is given as edges rather than an adjacency list, because an adjacency list cannot tell one
     * friendship listed twice from two real parallel edges. {@link #edgesFromAdjacency} converts a symmetric
     * adjacency list, treating a repeated pair as one edge.)
     *
     * <p>Time Complexity: O(V + E)
     * <p>Space Complexity: O(V + E)
     */
    public static <V> boolean hasCycle(List<Edge<V>> edges) {
        Map<V, List<Arc<V>>> adjacency = new LinkedHashMap<>();
        for (int index = 0; index < edges.size(); index++) {
            V u = edges.get(index).u();
            V v = edges.get(index).v();
            if (u.equals(v)) {
                return true;
            }
            adjacency.computeIfAbsent(u, k -> new ArrayList<>()).add(new Arc<>(v, index));
            adjacency.computeIfAbsent(v, k -> new ArrayList<>()).add(new Arc<>(u, index));
        }

        Set<V> visited = new HashSet<>();
        for (V root : adjacency.keySet()) {
            if (visited.contains(root)) {
                continue;
            }
            visited.add(root);
            Deque<Visit<V>> stack = new ArrayDeque<>();                  // (vertex, edge used to reach it)
            stack.push(new Visit<>(root, -1));
            while (!stack.isEmpty()) {
                Visit<V> current = stack.pop();
                for (Arc<V> arc : adjacency.get(current.vertex())) {
                    if (arc.edgeIndex() == current.arrivalEdge()) {
                        continue;
                    }
                    if (visited.contains(arc.to())) {
                        return true;
                    }
                    visited.add(arc.to());
                    stack.push(new Visit<>(arc.to(), arc.edgeIndex()));
                }
            }
        }
        return false;
    }

    /**
     * Turns a map {vertex to neighbours} into an edge list. In an undirected graph every edge appears at both
     * ends (u lists v and v lists u), so the mirrored entries collapse into one edge: between two different
     * vertices the multiplicity is the larger of the two directed counts (listing a pair twice from the same
     * side means two parallel edges). A vertex listing itself is a self-loop, once per listing.
     */
    public static <V> List<Edge<V>> edgesFromAdjacency(Map<V, List<V>> graph) {
        Map<Edge<V>, Integer> counts = new LinkedHashMap<>();
        for (Map.Entry<V, List<V>> entry : graph.entrySet()) {
            for (V v : entry.getValue()) {
                counts.merge(new Edge<>(entry.getKey(), v), 1, Integer::sum);
            }
        }
        List<Edge<V>> edges = new ArrayList<>();
        Set<Set<V>> done = new HashSet<>();
        for (Map.Entry<Edge<V>, Integer> entry : counts.entrySet()) {
            V u = entry.getKey().u();
            V v = entry.getKey().v();
            int count = entry.getValue();
            if (u.equals(v)) {
                for (int i = 0; i < count; i++) {
                    edges.add(new Edge<>(u, v));
                }
                continue;
            }
            if (!done.add(new HashSet<>(Arrays.asList(u, v)))) {
                continue;
            }
            int multiplicity = Math.max(count, counts.getOrDefault(new Edge<>(v, u), 0));
            for (int i = 0; i < multiplicity; i++) {
                edges.add(new Edge<>(u, v));
            }
        }
        return edges;
    }

    /**
     * Independent oracle: a graph is a forest exactly when E = V - C (edges = vertices - components); any extra
     * edge, including a parallel edge or a self-loop, means a cycle. Components come from union-find.
     */
    public static <V> boolean hasCycleByCounting(List<Edge<V>> edges) {
        Map<V, V> parent = new HashMap<>();
        for (Edge<V> edge : edges) {
            V rootU = find(parent, edge.u());
            V rootV = find(parent, edge.v());
            parent.put(rootU, rootV);
        }
        Set<V> vertices = new HashSet<>();
        for (Edge<V> edge : edges) {
            vertices.add(edge.u());
            vertices.add(edge.v());
        }
        Set<V> roots = new HashSet<>();
        for (V v : vertices) {
            roots.add(find(parent, v));
        }
        return edges.size() > vertices.size() - roots.size();
    }

    private static <V> V find(Map<V, V> parent, V start) {
        V v = start;
        parent.putIfAbsent(v, v);
        while (!parent.get(v).equals(v)) {
            parent.put(v, parent.get(parent.get(v)));
            v = parent.get(v);
        }
        return v;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Edge list from flat pairs: ints(1, 2, 2, 3) is [(1, 2), (2, 3)]. */
    private static List<Edge<Integer>> ints(int... flat) {
        List<Edge<Integer>> edges = new ArrayList<>();
        for (int i = 0; i < flat.length; i += 2) {
            edges.add(new Edge<>(flat[i], flat[i + 1]));
        }
        return edges;
    }

    private static int testNumber = 0;

    private static void expect(String name, boolean result, boolean expected) {
        testNumber++;
        check(testNumber, result == expected, name + " | Expected: " + expected + ", Got: " + result);
    }

    public static void main(String[] args) {
        expect("empty graph", hasCycle(ints()), false);
        expect("single edge", hasCycle(ints(1, 2)), false);
        expect("path", hasCycle(ints(1, 2, 2, 3, 3, 4)), false);
        expect("triangle", hasCycle(ints(1, 2, 2, 3, 3, 1)), true);
        expect("tree", hasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5)), false);
        expect("tree plus one edge", hasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5, 4, 5)), true);
        expect("self-loop", hasCycle(ints(1, 1)), true);
        expect("parallel edges", hasCycle(ints(1, 2, 1, 2)), true);
        expect("cycle in the second component", hasCycle(ints(1, 2, 3, 4, 4, 5, 5, 3)), true);
        expect("two separate trees", hasCycle(ints(1, 2, 3, 4)), false);
        List<Edge<Character>> square = List.of(new Edge<>('a', 'b'), new Edge<>('b', 'c'), new Edge<>('c', 'd'),
                new Edge<>('d', 'a'));
        expect("a 4-cycle", hasCycle(square), true);
        expect("reversed duplicate of the same pair", hasCycle(ints(1, 2, 2, 1)), true);

        testNumber++;
        Map<Integer, List<Integer>> mirrored = new LinkedHashMap<>();
        mirrored.put(0, List.of(1, 2));
        mirrored.put(1, List.of(0, 3));
        mirrored.put(2, List.of(0));
        mirrored.put(3, List.of(1));
        Map<Integer, List<Integer>> cyclic = new LinkedHashMap<>();
        cyclic.put(0, List.of(1, 2));
        cyclic.put(1, List.of(0, 2));
        cyclic.put(2, List.of(0, 1));
        boolean adjacencyOk = !hasCycle(edgesFromAdjacency(mirrored)) && hasCycle(edgesFromAdjacency(cyclic))
                && edgesFromAdjacency(mirrored).size() == 3 && edgesFromAdjacency(cyclic).size() == 3;
        check(testNumber, adjacencyOk,
                "adjacency-list input: mirrored entries are one edge (a tree is acyclic), a triangle is a cycle");

        testNumber++;
        java.util.Random rng = new java.util.Random(103);
        int bad = 0;
        int cyclicCount = 0;
        int acyclicCount = 0;
        String firstBad = "";
        for (int round = 0; round < 1500; round++) {
            int n = 1 + rng.nextInt(8);
            int count = rng.nextInt(9);
            List<Edge<Integer>> edges = new ArrayList<>();
            for (int i = 0; i < count; i++) {
                edges.add(new Edge<>(rng.nextInt(n), rng.nextInt(n)));
            }
            boolean result = hasCycle(edges);
            if (result) {
                cyclicCount++;
            } else {
                acyclicCount++;
            }
            if (result != hasCycleByCounting(edges)) {
                if (bad == 0) {
                    firstBad = edges.toString();
                }
                bad++;
            }
        }
        check(testNumber, bad == 0 && cyclicCount > 100 && acyclicCount > 100,
                "1500 seeded random multigraphs match the E > V - C oracle (" + cyclicCount + " cyclic, " + acyclicCount
                        + " acyclic) | Bad: " + bad + " " + firstBad);

        testNumber++;
        List<Edge<Integer>> path = new ArrayList<>();
        for (int i = 0; i < 100_000; i++) {
            path.add(new Edge<>(i, i + 1));
        }
        boolean pathAcyclic = !hasCycle(path);
        List<Edge<Integer>> ring = new ArrayList<>(path);
        ring.add(new Edge<>(100_000, 0));
        check(testNumber, pathAcyclic && hasCycle(ring),
                "a 100000-edge path, then closed into a ring (no recursion)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
