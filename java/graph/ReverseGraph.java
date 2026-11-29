/*
 * This problem was asked by Yahoo.
 *
 * Write an algorithm that computes the reversal of a directed graph. For
 * example, if a graph consists of A -> B -> C, it should become A <- B <- C
 */

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class ReverseGraph {

    private ReverseGraph() {
    }

    /**
     * Every edge u -> v becomes v -> u. Walk each adjacency list once and append u to v's list in the new graph.
     * Every vertex that appears anywhere (as a source or only as a target) is a key of the result, possibly with
     * an empty list, so no vertex is lost. Parallel edges are preserved, and the input graph is not modified.
     *
     * <p>{@code graph} is an adjacency list {vertex: successors}.
     *
     * <p>Time Complexity: O(V + E)
     * <p>Space Complexity: O(V + E)
     */
    public static <V> Map<V, List<V>> reverseGraph(Map<V, ? extends Collection<V>> graph) {
        Map<V, List<V>> reversed = new LinkedHashMap<>();
        for (V u : graph.keySet()) {
            reversed.put(u, new ArrayList<>());
        }
        for (Map.Entry<V, ? extends Collection<V>> entry : graph.entrySet()) {
            for (V v : entry.getValue()) {
                reversed.computeIfAbsent(v, k -> new ArrayList<>()).add(entry.getKey());
            }
        }
        return reversed;
    }

    /** Counts how many times each (u, v) edge occurs. */
    public static <V> Map<List<V>, Integer> edgeMultiset(Map<V, ? extends Collection<V>> graph) {
        Map<List<V>, Integer> counts = new HashMap<>();
        for (Map.Entry<V, ? extends Collection<V>> entry : graph.entrySet()) {
            for (V v : entry.getValue()) {
                counts.merge(List.of(entry.getKey(), v), 1, Integer::sum);
            }
        }
        return counts;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Insertion-ordered graph literal, so successor order is deterministic. */
    @SafeVarargs
    private static <V> Map<V, List<V>> graphOf(Map.Entry<V, List<V>>... entries) {
        Map<V, List<V>> graph = new LinkedHashMap<>();
        for (Map.Entry<V, List<V>> entry : entries) {
            graph.put(entry.getKey(), entry.getValue());
        }
        return graph;
    }

    public static void main(String[] args) {
        // A -> B -> C becomes A <- B <- C, i.e. B -> A and C -> B.
        Map<String, List<String>> result = reverseGraph(graphOf(
                Map.entry("A", List.of("B")), Map.entry("B", List.of("C")), Map.entry("C", List.<String>of())));
        Map<String, List<String>> expected = graphOf(
                Map.entry("A", List.<String>of()), Map.entry("B", List.of("A")), Map.entry("C", List.of("B")));
        check(1, result.equals(expected), "prompt example | Expected: " + expected + ", Got: " + result);

        check(2, reverseGraph(new LinkedHashMap<String, List<String>>()).isEmpty(), "empty graph");

        Map<String, List<String>> onlyTarget = reverseGraph(graphOf(Map.entry("A", List.of("B"))));
        check(3, onlyTarget.equals(graphOf(Map.entry("A", List.<String>of()), Map.entry("B", List.of("A")))),
                "a vertex that is only a target is kept | Got: " + onlyTarget);

        Map<Integer, List<Integer>> cycle = reverseGraph(graphOf(
                Map.entry(1, List.of(2, 3)), Map.entry(2, List.of(3)), Map.entry(3, List.of(1))));
        Map<Integer, List<Integer>> cycleExpected = graphOf(
                Map.entry(1, List.of(3)), Map.entry(2, List.of(1)), Map.entry(3, List.of(1, 2)));
        check(4, cycle.equals(cycleExpected), "cycle with a shortcut | Expected: " + cycleExpected + ", Got: " + cycle);

        Map<Integer, List<Integer>> loop = reverseGraph(graphOf(Map.entry(1, List.of(1))));
        check(5, loop.equals(graphOf(Map.entry(1, List.of(1)))), "self-loop is its own reverse | Got: " + loop);

        Map<Integer, List<Integer>> parallel = reverseGraph(graphOf(Map.entry(1, List.of(2, 2))));
        check(6, parallel.equals(graphOf(Map.entry(1, List.<Integer>of()), Map.entry(2, List.of(1, 1)))),
                "parallel edges are preserved | Got: " + parallel);

        Map<String, List<String>> original = graphOf(Map.entry("A", List.of("B", "C")), Map.entry("B", List.of("C")));
        Map<String, List<String>> snapshot = new LinkedHashMap<>();
        for (Map.Entry<String, List<String>> entry : original.entrySet()) {
            snapshot.put(entry.getKey(), new ArrayList<>(entry.getValue()));
        }
        reverseGraph(original);
        check(7, original.equals(snapshot), "input is not modified");

        Map<String, List<String>> twice = reverseGraph(reverseGraph(original));
        boolean ok = edgeMultiset(twice).equals(edgeMultiset(original)) && twice.keySet().equals(java.util.Set.of("A", "B", "C"));
        check(8, ok, "reversing twice gives back the same edges");

        Random rng = new Random(39);
        int bad = 0;
        for (int round = 0; round < 300; round++) {
            int n = rng.nextInt(8);
            Map<Integer, List<Integer>> graph = new LinkedHashMap<>();
            for (int v = 0; v < n; v++) {
                List<Integer> successors = new ArrayList<>();
                int count = rng.nextInt(4);
                for (int k = 0; k < count; k++) {
                    successors.add(rng.nextInt(n));
                }
                graph.put(v, successors);
            }
            Map<List<Integer>, Integer> flipped = new HashMap<>();
            for (Map.Entry<List<Integer>, Integer> edge : edgeMultiset(graph).entrySet()) {
                flipped.put(List.of(edge.getKey().get(1), edge.getKey().get(0)), edge.getValue());
            }
            if (!edgeMultiset(reverseGraph(graph)).equals(flipped)) {
                bad++;
            }
        }
        check(9, bad == 0, "300 seeded random graphs: the edge multiset is exactly flipped | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
