/*
 * This problem was asked by Microsoft.
 *
 * Recall that the minimum spanning tree is the subset of edges of a tree
 * that connect all its vertices with the smallest possible total edge
 * weight. Given an undirected graph with weighted edges, compute the
 * maximum weight spanning tree
 */

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public final class MaximumSpanningTree {

    private MaximumSpanningTree() {
    }

    /** An undirected weighted edge (u, v, weight). */
    public record Edge<V>(V u, V v, long weight) {
    }

    /** The total weight and the chosen edges, in the order chosen (Python's (total_weight, chosen_edges) tuple). */
    public record Result<V>(long total, List<Edge<V>> chosen) {
    }

    /**
     * Kruskal's algorithm run from the heaviest edge down: sort the edges by weight descending and keep an edge
     * exactly when it joins two groups not yet connected (tracked with a union-find structure), skipping edges that
     * would close a cycle. The same exchange argument that makes Kruskal optimal for minimum trees works for maximum
     * ones (it is the minimum spanning tree of the negated weights).
     *
     * <p>{@code edges} is a list of (u, v, weight); weights may be negative or equal, parallel edges and self-loops
     * are fine (loops are never chosen). {@code vertices} lists extra vertices that have no edges. Returns the total
     * weight and the chosen edges in the order chosen. A graph with one vertex yields (0, []). Throws
     * {@link IllegalArgumentException} if the graph is disconnected, since no spanning tree exists. Weights are
     * longs and the total is accumulated with {@link Math#addExact}.
     *
     * <p>Time Complexity: O(E log E)
     * <p>Space Complexity: O(V)
     */
    public static <V> Result<V> maximumSpanningTree(List<Edge<V>> edges, Collection<V> vertices) {
        Set<V> allVertices = new LinkedHashSet<>(vertices);
        for (Edge<V> edge : edges) {
            allVertices.add(edge.u());
            allVertices.add(edge.v());
        }

        Map<V, V> parent = new HashMap<>();
        for (V v : allVertices) {
            parent.put(v, v);
        }

        List<Edge<V>> sorted = new ArrayList<>(edges);
        sorted.sort((a, b) -> Long.compare(b.weight(), a.weight()));   // stable, heaviest first

        List<Edge<V>> chosen = new ArrayList<>();
        long total = 0;
        for (Edge<V> edge : sorted) {
            V rootU = find(parent, edge.u());
            V rootV = find(parent, edge.v());
            if (!rootU.equals(rootV)) {
                parent.put(rootU, rootV);
                chosen.add(edge);
                total = Math.addExact(total, edge.weight());
            }
        }

        if (chosen.size() != Math.max(allVertices.size() - 1, 0)) {
            throw new IllegalArgumentException("graph is not connected, so it has no spanning tree");
        }
        return new Result<>(total, chosen);
    }

    public static <V> Result<V> maximumSpanningTree(List<Edge<V>> edges) {
        return maximumSpanningTree(edges, List.of());
    }

    private static <V> V find(Map<V, V> parent, V v) {
        while (!parent.get(v).equals(v)) {
            parent.put(v, parent.get(parent.get(v)));          // path halving
            v = parent.get(v);
        }
        return v;
    }

    /** Independent oracle: try every set of V - 1 edges, keep those that connect everything. */
    public static <V> long maximumSpanningTreeWeightBruteForce(List<Edge<V>> edges, Collection<V> vertices) {
        Set<V> allVertices = new LinkedHashSet<>(vertices);
        for (Edge<V> edge : edges) {
            allVertices.add(edge.u());
            allVertices.add(edge.v());
        }
        int n = allVertices.size();
        if (n <= 1) {
            return 0;
        }
        long[] best = {0};
        boolean[] found = {false};
        combine(edges, n - 1, 0, new ArrayList<>(), allVertices, best, found);
        if (!found[0]) {
            throw new IllegalArgumentException("graph is not connected");
        }
        return best[0];
    }

    public static <V> long maximumSpanningTreeWeightBruteForce(List<Edge<V>> edges) {
        return maximumSpanningTreeWeightBruteForce(edges, List.of());
    }

    private static <V> void combine(List<Edge<V>> edges, int size, int start, List<Edge<V>> subset, Set<V> vertices,
                                    long[] best, boolean[] found) {
        if (subset.size() == size) {
            Set<V> reached = new HashSet<>();
            reached.add(vertices.iterator().next());
            boolean grew = true;
            while (grew) {
                grew = false;
                for (Edge<V> e : subset) {
                    if (reached.contains(e.u()) != reached.contains(e.v())) {
                        reached.add(e.u());
                        reached.add(e.v());
                        grew = true;
                    }
                }
            }
            if (reached.size() == vertices.size()) {
                long weight = 0;
                for (Edge<V> e : subset) {
                    weight += e.weight();
                }
                if (!found[0] || weight > best[0]) {
                    best[0] = weight;
                    found[0] = true;
                }
            }
            return;
        }
        for (int i = start; i < edges.size(); i++) {
            subset.add(edges.get(i));
            combine(edges, size, i + 1, subset, vertices, best, found);
            subset.remove(subset.size() - 1);
        }
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static <V> Edge<V> e(V u, V v, long w) {
        return new Edge<>(u, v, w);
    }

    public static void main(String[] args) {
        Result<String> r = maximumSpanningTree(List.of(e("a", "b", 1), e("b", "c", 2), e("a", "c", 3)));
        check(1, r.total() == 5 && r.chosen().size() == 2,
                "triangle keeps the two heaviest edges | Expected: 5, Got: " + r.total() + ", " + r.chosen());

        Result<Integer> ri = maximumSpanningTree(List.of(e(1, 2, 10), e(2, 3, 5), e(3, 4, 7), e(1, 4, 2), e(1, 3, 9)));
        check(2, ri.total() == 26, "4 vertices: 10 + 9 + 7 | Expected: 26, Got: " + ri.total() + ", " + ri.chosen());

        Result<String> single = maximumSpanningTree(new ArrayList<Edge<String>>(), List.of("x"));
        check(3, single.total() == 0 && single.chosen().isEmpty(), "one vertex, no edges");

        ri = maximumSpanningTree(List.of(e(1, 2, -4), e(2, 3, -1), e(1, 3, -9)));
        check(4, ri.total() == -5, "all weights negative: the least negative edges win | Expected: -5, Got: " + ri.total());

        ri = maximumSpanningTree(List.of(e(1, 1, 100), e(1, 2, 3), e(1, 2, 8)));
        check(5, ri.total() == 8 && ri.chosen().equals(List.of(e(1, 2, 8))),
                "self-loops are ignored and the heavier parallel edge wins | Got: " + ri.total() + ", " + ri.chosen());

        String[] names = {"two components", "an isolated extra vertex"};
        List<List<Edge<Integer>>> graphEdges = List.of(List.of(e(1, 2, 5L), e(3, 4, 6L)), List.of(e(1, 2, 5L)));
        List<List<Integer>> graphVertices = List.of(List.of(), List.of(9));
        for (int i = 0; i < 2; i++) {
            try {
                maximumSpanningTree(graphEdges.get(i), graphVertices.get(i));
                check(6 + i, false, names[i] + " | Expected: IllegalArgumentException");
            } catch (IllegalArgumentException expected) {
                check(6 + i, true, names[i] + " raises IllegalArgumentException");
            }
        }

        java.util.Random rng = new java.util.Random(53);
        int bad = 0;
        int tested = 0;
        List<Edge<Integer>> firstBad = null;
        for (int round = 0; round < 300; round++) {
            int n = 1 + rng.nextInt(6);
            List<Edge<Integer>> edges = new ArrayList<>();
            for (int u = 0; u < n; u++) {
                for (int v = u + 1; v < n; v++) {
                    if (rng.nextDouble() < 0.6) {
                        edges.add(e(u, v, rng.nextInt(15) - 5));
                    }
                }
            }
            List<Integer> vertices = new ArrayList<>();
            for (int v = 0; v < n; v++) {
                vertices.add(v);
            }
            long expected;
            try {
                expected = maximumSpanningTreeWeightBruteForce(edges, vertices);
            } catch (IllegalArgumentException disconnected) {
                continue;                                  // disconnected sample: covered by tests 6 and 7
            }
            tested++;
            Result<Integer> got = maximumSpanningTree(edges, vertices);
            long sum = 0;
            for (Edge<Integer> edge : got.chosen()) {
                sum += edge.weight();
            }
            if (got.total() != expected || got.chosen().size() != n - 1 || sum != got.total()) {
                bad++;
                if (firstBad == null) {
                    firstBad = edges;
                }
            }
        }
        check(8, bad == 0 && tested > 50, tested + " connected random graphs match the exhaustive best tree | Bad: " + firstBad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
