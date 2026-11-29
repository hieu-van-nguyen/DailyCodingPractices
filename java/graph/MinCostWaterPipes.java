/*
 * This problem was asked by Samsung.
 *
 * A group of houses is connected to the main water plant by means of a set of
 * pipes. A house can either be connected by a set of pipes extending directly
 * to the plant, or indirectly by a pipe to a nearby house which is otherwise
 * connected.
 *
 * For example, here is a possible configuration, where A, B, and C are
 * houses, and arrows represent pipes:
 *
 * A <--> B <--> C <--> plant
 *
 * Each pipe has an associated cost, which the utility company would like to
 * minimize. Given an undirected graph of pipe connections, return the lowest
 * cost configuration of pipes such that each house has access to water.
 *
 * In the following setup, for example, we can remove all but the pipes from
 * plant to A, plant to B, and B to C, for a total cost of 16.
 *
 * pipes = {
 *     'plant': {'A': 1, 'B': 5, 'C': 20},
 *     'A': {'C': 15},
 *     'B': {'C': 10},
 *     'C': {}
 * }
 *
 * (In Java the pipes are a Map<String, Map<String, Integer>> with the same shape.)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Set;
import java.util.TreeSet;

public final class MinCostWaterPipes {

    private MinCostWaterPipes() {
    }

    /** One chosen pipe between two places. */
    public record Pipe<T>(T a, T b, int cost) {
    }

    /** Total cost and the chosen pipes (Python's (total cost, list of (a, b, cost)) tuple). */
    public record Result<T>(long cost, List<Pipe<T>> chosen) {
    }

    /**
     * Every house must be connected, directly or through other houses, to the plant using the cheapest possible set
     * of pipes: a minimum spanning tree of the pipe graph (a cheapest connected set never contains a cycle, since
     * any pipe on a cycle could be dropped). Prim's algorithm grows it from the plant: keep a min-heap of pipes
     * leaving the connected part, and repeatedly add the cheapest pipe that reaches a new house.
     *
     * <p>{@code pipes} is {place: {other place: cost}}; each pipe is undirected, so it may be listed from either end
     * or both (if the two listings disagree, the cheaper one is used). Houses that only appear as someone's
     * neighbour are included. Costs must not be negative. Heap ties are broken by the places' string forms
     * (Python's repr), which keeps the result deterministic.
     *
     * <p>Returns the total cost (a long) and the chosen pipes. Throws {@link IllegalArgumentException} if
     * {@code plant} is not in the graph, a cost is negative, or some house cannot be reached from the plant.
     *
     * <p>Time Complexity: O(E log V)
     * <p>Space Complexity: O(V + E)
     */
    public static <T> Result<T> minCostPipes(Map<T, Map<T, Integer>> pipes, T plant) {
        Map<T, Map<T, Integer>> adjacency = new LinkedHashMap<>();
        for (Map.Entry<T, Map<T, Integer>> entry : pipes.entrySet()) {
            T a = entry.getKey();
            adjacency.computeIfAbsent(a, k -> new LinkedHashMap<>());
            for (Map.Entry<T, Integer> pipe : entry.getValue().entrySet()) {
                T b = pipe.getKey();
                int cost = pipe.getValue();
                if (cost < 0) {
                    throw new IllegalArgumentException("pipe costs must not be negative");
                }
                adjacency.computeIfAbsent(b, k -> new LinkedHashMap<>());
                adjacency.get(a).merge(b, cost, Math::min);
                adjacency.get(b).merge(a, cost, Math::min);
            }
        }
        if (!adjacency.containsKey(plant)) {
            throw new IllegalArgumentException("'" + plant + "' is not in the pipe graph");
        }

        Set<T> connected = new HashSet<>();
        connected.add(plant);
        PriorityQueue<Candidate<T>> heap = new PriorityQueue<>();
        for (Map.Entry<T, Integer> e : adjacency.get(plant).entrySet()) {
            heap.add(new Candidate<>(e.getValue(), plant, e.getKey()));
        }
        List<Pipe<T>> chosen = new ArrayList<>();
        long total = 0;
        while (!heap.isEmpty() && connected.size() < adjacency.size()) {
            Candidate<T> best = heap.poll();
            if (connected.contains(best.b)) {
                continue;
            }
            connected.add(best.b);
            chosen.add(new Pipe<>(best.a, best.b, best.cost));
            total += best.cost;
            for (Map.Entry<T, Integer> e : adjacency.get(best.b).entrySet()) {
                if (!connected.contains(e.getKey())) {
                    heap.add(new Candidate<>(e.getValue(), best.b, e.getKey()));
                }
            }
        }

        if (connected.size() < adjacency.size()) {
            TreeSet<String> missing = new TreeSet<>();
            for (T place : adjacency.keySet()) {
                if (!connected.contains(place)) {
                    missing.add("'" + place + "'");
                }
            }
            throw new IllegalArgumentException("houses " + missing + " cannot be reached from the plant");
        }
        return new Result<>(total, chosen);
    }

    /** Convenience overload with the default plant name "plant". */
    public static Result<String> minCostPipes(Map<String, Map<String, Integer>> pipes) {
        return minCostPipes(pipes, "plant");
    }

    /** Heap entry ordered by (cost, repr(a), repr(b)). */
    private static final class Candidate<T> implements Comparable<Candidate<T>> {
        final int cost;
        final T a;
        final T b;
        final String aName;
        final String bName;

        Candidate(int cost, T a, T b) {
            this.cost = cost;
            this.a = a;
            this.b = b;
            this.aName = String.valueOf(a);
            this.bName = String.valueOf(b);
        }

        @Override
        public int compareTo(Candidate<T> o) {
            int c = Integer.compare(cost, o.cost);
            if (c == 0) {
                c = aName.compareTo(o.aName);
            }
            if (c == 0) {
                c = bName.compareTo(o.bName);
            }
            return c;
        }
    }

    /**
     * Independent oracle: try every subset of pipes and keep the cheapest one that connects everything. Returns null
     * if no subset connects every place to the plant.
     */
    public static <T> Long minCostPipesBruteForce(Map<T, Map<T, Integer>> pipes, T plant) {
        Map<Set<T>, Integer> edges = new LinkedHashMap<>();
        for (Map.Entry<T, Map<T, Integer>> entry : pipes.entrySet()) {
            for (Map.Entry<T, Integer> pipe : entry.getValue().entrySet()) {
                Set<T> key = new HashSet<>(Arrays.asList(entry.getKey(), pipe.getKey()));
                edges.merge(key, pipe.getValue(), Math::min);
            }
        }
        Set<T> nodes = new HashSet<>();
        nodes.add(plant);
        for (Map.Entry<T, Map<T, Integer>> entry : pipes.entrySet()) {
            nodes.add(entry.getKey());
            nodes.addAll(entry.getValue().keySet());
        }
        List<Map.Entry<Set<T>, Integer>> edgeList = new ArrayList<>(edges.entrySet());
        Long best = null;
        for (int mask = 0; mask < (1 << edgeList.size()); mask++) {
            List<Set<T>> picked = new ArrayList<>();
            long cost = 0;
            for (int i = 0; i < edgeList.size(); i++) {
                if ((mask >> i & 1) == 1) {
                    picked.add(edgeList.get(i).getKey());
                    cost += edgeList.get(i).getValue();
                }
            }
            if (best != null && cost >= best) {
                continue;
            }
            Set<T> reached = new HashSet<>();
            reached.add(plant);
            List<T> frontier = new ArrayList<>();
            frontier.add(plant);
            while (!frontier.isEmpty()) {
                T here = frontier.remove(frontier.size() - 1);
                for (Set<T> key : picked) {
                    if (key.contains(here)) {
                        T there = here;
                        for (T x : key) {
                            if (!x.equals(here)) {
                                there = x;
                            }
                        }
                        if (reached.add(there)) {
                            frontier.add(there);
                        }
                    }
                }
            }
            if (reached.containsAll(nodes)) {
                best = cost;
            }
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

    /** Builds {place: {other: cost}} from alternating place / pipe-list arguments: node("A", "B", 2, "C", 3). */
    private static Map<String, Integer> node(Object... pairs) {
        Map<String, Integer> m = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            m.put((String) pairs[i], (Integer) pairs[i + 1]);
        }
        return m;
    }

    private static Set<Set<String>> pairSet(List<Pipe<String>> chosen) {
        Set<Set<String>> result = new HashSet<>();
        for (Pipe<String> p : chosen) {
            result.add(new HashSet<>(Arrays.asList(p.a(), p.b())));
        }
        return result;
    }

    public static void main(String[] args) {
        Map<String, Map<String, Integer>> pipes = new LinkedHashMap<>();
        pipes.put("plant", node("A", 1, "B", 5, "C", 20));
        pipes.put("A", node("C", 15));
        pipes.put("B", node("C", 10));
        pipes.put("C", node());
        Result<String> r = minCostPipes(pipes);
        check(1, r.cost() == 16, "prompt example | Expected: 16, Got: " + r.cost());
        check(2, pairSet(r.chosen()).equals(Set.of(Set.of("plant", "A"), Set.of("plant", "B"), Set.of("B", "C"))),
                "the pipes kept are plant-A, plant-B and B-C | Got: " + r.chosen());

        Map<String, Map<String, Integer>> g = new LinkedHashMap<>();
        g.put("plant", node());
        r = minCostPipes(g);
        check(3, r.cost() == 0 && r.chosen().isEmpty(), "no houses: nothing to lay");

        g = new LinkedHashMap<>();
        g.put("plant", node("A", 4));
        check(4, minCostPipes(g).cost() == 4, "one house | Got: " + minCostPipes(g).cost());

        g = new LinkedHashMap<>();
        g.put("plant", node("A", 3));
        g.put("B", node("A", 2));
        check(5, minCostPipes(g).cost() == 5, "pipes may be listed from the house's side | Got: " + minCostPipes(g).cost());

        g = new LinkedHashMap<>();
        g.put("plant", node("A", 3));
        g.put("A", node("plant", 7));
        check(6, minCostPipes(g).cost() == 3, "a pipe listed twice with different costs uses the cheaper | Got: "
                + minCostPipes(g).cost());

        g = new LinkedHashMap<>();
        g.put("plant", node("A", 0, "B", 0));
        g.put("A", node("B", 0));
        check(7, minCostPipes(g).cost() == 0, "free pipes | Got: " + minCostPipes(g).cost());

        g = new LinkedHashMap<>();
        g.put("p", node("A", 1, "B", 1, "C", 1));
        g.put("A", node("B", 1));
        g.put("B", node("C", 1));
        r = minCostPipes(g, "p");
        check(8, r.cost() == 3 && r.chosen().size() == 3, "a different plant name, with ties | Got: " + r.cost());

        List<String> errors = new ArrayList<>();
        Map<String, Map<String, Integer>> unreachable = new LinkedHashMap<>();
        unreachable.put("plant", node("A", 1));
        unreachable.put("B", node("C", 1));
        Map<String, Map<String, Integer>> noPlant = new LinkedHashMap<>();
        noPlant.put("A", node("B", 1));
        Map<String, Map<String, Integer>> negative = new LinkedHashMap<>();
        negative.put("plant", node("A", -1));
        List<String> errorNames = List.of("house not reachable", "no plant", "negative cost");
        List<Map<String, Map<String, Integer>>> errorData = List.of(unreachable, noPlant, negative);
        for (int i = 0; i < errorData.size(); i++) {
            try {
                minCostPipes(errorData.get(i), "plant");
                errors.add(errorNames.get(i));
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(9, errors.isEmpty(),
                "unreachable houses, a missing plant and negative costs raise IllegalArgumentException | Accepted: " + errors);

        java.util.Random rng = new java.util.Random(116);
        int bad = 0;
        int checked = 0;
        Map<String, Map<String, Integer>> firstBad = null;
        for (int round = 0; round < 500; round++) {
            List<String> names = new ArrayList<>();
            names.add("plant");
            int houses = rng.nextInt(6);
            for (int i = 0; i < houses; i++) {
                names.add(String.valueOf((char) (65 + i)));
            }
            Map<String, Map<String, Integer>> data = new LinkedHashMap<>();
            for (String n : names) {
                data.put(n, new LinkedHashMap<>());
            }
            int pipeCount = rng.nextInt(10);
            for (int k = 0; k < pipeCount; k++) {
                if (names.size() > 1) {
                    int ai = rng.nextInt(names.size());
                    int bi = rng.nextInt(names.size() - 1);
                    if (bi >= ai) {
                        bi++;
                    }
                    data.get(names.get(ai)).put(names.get(bi), rng.nextInt(10));
                }
            }
            Long expected = minCostPipesBruteForce(data, "plant");
            Long cost;
            List<Pipe<String>> chosen = null;
            try {
                Result<String> got = minCostPipes(data);
                cost = got.cost();
                chosen = got.chosen();
            } catch (IllegalArgumentException e) {
                cost = null;
            }
            if (cost != null) {
                checked++;
            }
            boolean mismatch = !java.util.Objects.equals(cost, expected);
            if (!mismatch && cost != null) {
                long sum = 0;
                for (Pipe<String> p : chosen) {
                    sum += p.cost();
                }
                mismatch = chosen.size() != names.size() - 1 || sum != cost;
            }
            if (mismatch) {
                bad++;
                if (firstBad == null) {
                    firstBad = data;
                }
            }
        }
        check(10, bad == 0 && checked > 100, "500 seeded random networks match trying every subset of pipes, including "
                + "which are disconnected (" + checked + " connected) | Bad: " + firstBad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
