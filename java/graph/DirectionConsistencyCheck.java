/*
 * This problem was asked by Uber.
 *
 * A rule looks like this:
 *
 * A NE B
 *
 * This means this means point A is located northeast of point B.
 *
 * A SW C
 *
 * means that A is southwest of C.
 *
 * Given a list of rules, check if the sum of the rules validate. For
 * example:
 *
 * A N B
 * B NE C
 * C N A
 *
 * does not validate, since A cannot be both north and south of C.
 *
 * A NW B
 * A N B
 *
 * is considered valid.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

public final class DirectionConsistencyCheck {

    private DirectionConsistencyCheck() {
    }

    /** One rule "a direction b": point a lies in the given compass direction (N, S, E, W, NE, NW, SE, SW) of b. */
    public record Rule<P>(P a, String direction, P b) {
        @Override
        public String toString() {
            return "(" + a + ", " + direction + ", " + b + ")";
        }
    }

    /** (dy, dx) per direction: +1 means "greater than" on that axis, -1 "less than", 0 unconstrained. */
    private static final Map<String, int[]> DIRECTION_DELTAS = Map.of(
            "N", new int[]{1, 0},
            "S", new int[]{-1, 0},
            "E", new int[]{0, 1},
            "W", new int[]{0, -1},
            "NE", new int[]{1, 1},
            "NW", new int[]{1, -1},
            "SE", new int[]{-1, 1},
            "SW", new int[]{-1, -1});

    private static <P> void addEdge(Map<P, List<P>> graph, P u, P v) {
        graph.computeIfAbsent(u, k -> new ArrayList<>()).add(v);
        graph.computeIfAbsent(v, k -> new ArrayList<>());
    }

    private static <P> void addNode(Map<P, List<P>> graph, P u) {
        graph.computeIfAbsent(u, k -> new ArrayList<>());
    }

    /** Colour-based depth-first cycle detection, iterative so very long chains cannot overflow the stack. */
    private static <P> boolean hasCycle(Map<P, List<P>> graph) {
        final int white = 0;
        final int gray = 1;
        final int black = 2;
        Map<P, Integer> color = new HashMap<>();
        for (P node : graph.keySet()) {
            color.put(node, white);
        }
        for (P root : graph.keySet()) {
            if (color.get(root) != white) {
                continue;
            }
            ArrayDeque<P> nodes = new ArrayDeque<>();
            ArrayDeque<Iterator<P>> iterators = new ArrayDeque<>();
            color.put(root, gray);
            nodes.push(root);
            iterators.push(graph.get(root).iterator());
            while (!nodes.isEmpty()) {
                Iterator<P> it = iterators.peek();
                if (it.hasNext()) {
                    P neighbor = it.next();
                    int c = color.get(neighbor);
                    if (c == gray) {
                        return true;
                    }
                    if (c == white) {
                        color.put(neighbor, gray);
                        nodes.push(neighbor);
                        iterators.push(graph.get(neighbor).iterator());
                    }
                } else {
                    color.put(nodes.pop(), black);
                    iterators.pop();
                }
            }
        }
        return false;
    }

    /**
     * Each rule "A dir B" implies strict-inequality constraints on A and B's (unknown) coordinates along one or
     * both axes -- e.g. "N" means A.y &gt; B.y, "NE" means both A.y &gt; B.y and A.x &gt; B.x. Model each axis as its
     * own directed "greater than" graph (edge u -&gt; v means u &gt; v on that axis) and add the implied edge(s) for
     * every rule. The rules are jointly satisfiable (some assignment of coordinates exists) exactly when neither
     * graph has a cycle -- a cycle would require some point to be strictly greater than itself. An unknown
     * direction name throws {@link NoSuchElementException} (Python: KeyError).
     *
     * <p>Time Complexity: O(n + m), where n is the number of points and m the number of rules
     * <p>Space Complexity: O(n + m)
     */
    public static <P> boolean rulesAreValid(List<Rule<P>> rules) {
        Map<P, List<P>> yGraph = new LinkedHashMap<>();
        Map<P, List<P>> xGraph = new LinkedHashMap<>();

        for (Rule<P> rule : rules) {
            int[] delta = DIRECTION_DELTAS.get(rule.direction());
            if (delta == null) {
                throw new NoSuchElementException("unknown direction: " + rule.direction());
            }
            P a = rule.a();
            P b = rule.b();
            int dy = delta[0];
            int dx = delta[1];
            if (dy == 1) {
                addEdge(yGraph, a, b);
            } else if (dy == -1) {
                addEdge(yGraph, b, a);
            } else {
                addNode(yGraph, a);
                addNode(yGraph, b);
            }

            if (dx == 1) {
                addEdge(xGraph, a, b);
            } else if (dx == -1) {
                addEdge(xGraph, b, a);
            } else {
                addNode(xGraph, a);
                addNode(xGraph, b);
            }
        }

        return !hasCycle(yGraph) && !hasCycle(xGraph);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Rule<String> r(String a, String direction, String b) {
        return new Rule<>(a, direction, b);
    }

    public static void main(String[] args) {
        List<List<Rule<String>>> ruleSets = List.of(
                List.of(r("A", "N", "B"), r("B", "NE", "C"), r("C", "N", "A")),
                List.of(r("A", "NW", "B"), r("A", "N", "B")),
                List.of(r("A", "N", "B"), r("A", "N", "B")),        // duplicate rule, no contradiction
                List.of(r("A", "N", "B"), r("B", "N", "A")),        // direct 2-cycle: A>B and B>A on the y-axis
                List.of(r("A", "E", "B"), r("B", "E", "C")),        // transitive chain, no contradiction
                List.of());                                         // no rules at all
        boolean[] expected = {false, true, true, false, true, true};
        for (int i = 0; i < ruleSets.size(); i++) {
            boolean result = rulesAreValid(ruleSets.get(i));
            check(i + 1, result == expected[i], "rules=" + ruleSets.get(i) + " | Expected: " + expected[i] + ", Got: " + result);
        }

        // Extra Java-side checks.
        int number = ruleSets.size();

        number++;
        check(number, rulesAreValid(List.of(r("A", "N", "B"), r("B", "E", "A")))
                        && !rulesAreValid(List.of(r("A", "NE", "B"), r("B", "NW", "A"))),
                "the two axes are independent: A N B + B E A is fine, A NE B + B NW A contradicts on the y-axis");

        number++;
        check(number, !rulesAreValid(List.of(r("A", "N", "A"))) && !rulesAreValid(List.of(r("A", "SW", "B"), r("B", "SW", "A"))),
                "a point north of itself, and mutual southwest rules, are contradictions");

        number++;
        boolean threw = false;
        try {
            rulesAreValid(List.of(r("A", "UP", "B")));
        } catch (NoSuchElementException e) {
            threw = true;
        }
        check(number, threw, "an unknown direction name throws NoSuchElementException");

        number++;
        List<Rule<Integer>> chain = new ArrayList<>();
        for (int i = 0; i < 100_000; i++) {
            chain.add(new Rule<>(i, "N", i + 1));
        }
        boolean chainValid = rulesAreValid(chain);
        chain.add(new Rule<>(100_000, "N", 0));
        check(number, chainValid && !rulesAreValid(chain), "a 100000-rule chain is valid, and closing it into a ring is not (no recursion)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
