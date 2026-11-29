/*
 * This problem was asked by Google.
 *
 * You are given a starting state start, a list of transition probabilities
 * for a Markov chain, and a number of steps numSteps. Run the Markov chain
 * starting from start for numSteps and compute the number of times we
 * visited each state.
 *
 * For example, given the starting state a, number of steps 5000, and the
 * following transition probabilities (each entry is source, target, probability;
 * in Java a list of Transition objects):
 *
 * [
 *   ('a', 'a', 0.9),
 *   ('a', 'b', 0.075),
 *   ('a', 'c', 0.025),
 *   ('b', 'a', 0.15),
 *   ('b', 'b', 0.8),
 *   ('b', 'c', 0.05),
 *   ('c', 'a', 0.25),
 *   ('c', 'b', 0.25),
 *   ('c', 'c', 0.5)
 * ]
 *
 * One instance of running this Markov chain might produce
 * { 'a': 3012, 'b': 1656, 'c': 332 }.
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Random;
import java.util.function.DoubleSupplier;

public final class MarkovChain {

    private MarkovChain() {
    }

    /** One edge of the chain: from {@code source} to {@code target} with the given probability. */
    public record Transition<S>(S source, S target, double probability) {
    }

    public static final List<Transition<Character>> EXAMPLE_TRANSITIONS = List.of(
            new Transition<>('a', 'a', 0.9), new Transition<>('a', 'b', 0.075), new Transition<>('a', 'c', 0.025),
            new Transition<>('b', 'a', 0.15), new Transition<>('b', 'b', 0.8), new Transition<>('b', 'c', 0.05),
            new Transition<>('c', 'a', 0.25), new Transition<>('c', 'b', 0.25), new Transition<>('c', 'c', 0.5));

    /** Cumulative outgoing-probability table of one state. */
    private static final class Row<S> {
        final List<S> targets = new ArrayList<>();
        final List<Double> cumulative = new ArrayList<>();
    }

    /** Uses {@link Math#random()} as the source of uniform draws in [0, 1). */
    public static <S> Map<S, Integer> runMarkovChain(S start, List<Transition<S>> transitions, int numSteps) {
        return runMarkovChain(start, transitions, numSteps, Math::random);
    }

    /**
     * Counts visits to each state over {@code numSteps} states, in the same sense as the prompt's example (whose
     * counts sum to numSteps): the starting state is the first visit and each of the remaining numSteps - 1
     * transitions adds one more. So the counts always sum to exactly numSteps (numSteps = 0, or a negative
     * number, gives an empty map).
     *
     * <p>Each state's outgoing probabilities are turned into a cumulative table once, and every step is a binary
     * search of one uniform draw in [0, 1) (the same technique as a weighted random choice). {@code uniform} is
     * injectable for deterministic tests. The result keeps first-visit order.
     *
     * <p>Throws {@link IllegalArgumentException} if some state's outgoing probabilities don't sum to 1, or the
     * walk reaches a state with no outgoing transitions.
     *
     * <p>Time Complexity: O(numSteps * log k), k = outgoing edges per state
     * <p>Space Complexity: O(number of transitions)
     */
    public static <S> Map<S, Integer> runMarkovChain(S start, List<Transition<S>> transitions, int numSteps,
                                                     DoubleSupplier uniform) {
        Map<S, Row<S>> table = new HashMap<>();
        for (Transition<S> t : transitions) {
            Row<S> row = table.computeIfAbsent(t.source(), k -> new Row<>());
            row.targets.add(t.target());
            double previous = row.cumulative.isEmpty() ? 0.0 : row.cumulative.get(row.cumulative.size() - 1);
            row.cumulative.add(previous + t.probability());
        }

        for (Map.Entry<S, Row<S>> entry : table.entrySet()) {
            List<Double> cumulative = entry.getValue().cumulative;
            if (Math.abs(cumulative.get(cumulative.size() - 1) - 1.0) > 1e-9) {
                throw new IllegalArgumentException("probabilities leaving " + entry.getKey() + " must sum to 1");
            }
        }

        Map<S, Integer> visits = new LinkedHashMap<>();
        S state = start;
        for (int step = 0; step < numSteps; step++) {
            visits.merge(state, 1, Integer::sum);
            if (step == numSteps - 1) {
                break;
            }
            Row<S> row = table.get(state);
            if (row == null) {
                throw new IllegalArgumentException("state " + state + " has no outgoing transitions");
            }
            int index = bisectRight(row.cumulative, uniform.getAsDouble());
            state = row.targets.get(Math.min(index, row.targets.size() - 1));
        }
        return visits;
    }

    /** First index whose value is strictly greater than {@code x} (Python's bisect_right). */
    private static int bisectRight(List<Double> sorted, double x) {
        int lo = 0;
        int hi = sorted.size();
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (x < sorted.get(mid)) {
                hi = mid;
            } else {
                lo = mid + 1;
            }
        }
        return lo;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** A supplier replaying the given draws in order (NoSuchElementException once they run out). */
    private static DoubleSupplier draws(double... values) {
        Iterator<Double> it = java.util.stream.DoubleStream.of(values).boxed().iterator();
        return () -> {
            if (!it.hasNext()) {
                throw new NoSuchElementException("no more draws");
            }
            return it.next();
        };
    }

    public static void main(String[] args) {
        // Hand-traced: from a, 0.95 lands past a's 0.9 edge -> b; from b, 0.0 -> a;
        // from a, 0.99 -> c; from c, 0.5 hits the 0.5 edge exactly -> next bucket c.
        // Visits: a, b, a, c, c.
        Map<Character, Integer> result = runMarkovChain('a', EXAMPLE_TRANSITIONS, 5, draws(0.95, 0.0, 0.99, 0.5));
        Map<Character, Integer> expected = Map.of('a', 2, 'b', 1, 'c', 2);
        check(1, result.equals(expected), "deterministic walk a,b,a,c,c | Expected: " + expected + ", Got: " + result);

        // An absorbing state keeps the walk in place.
        List<Transition<Character>> absorbing = List.of(new Transition<>('a', 'b', 1.0), new Transition<>('b', 'b', 1.0));
        result = runMarkovChain('a', absorbing, 5, () -> 0.3);
        expected = Map.of('a', 1, 'b', 4);
        check(2, result.equals(expected), "absorbing state | Expected: " + expected + ", Got: " + result);

        result = runMarkovChain('a', EXAMPLE_TRANSITIONS, 1);
        check(3, result.equals(Map.of('a', 1)), "one step visits only the start | Got: " + result);
        check(4, runMarkovChain('a', EXAMPLE_TRANSITIONS, 0).isEmpty(), "zero steps");

        // Seeded live run: only hard invariants -- counts sum to numSteps and every visited state belongs to the
        // chain. No frequency assertions.
        Random rng = new Random(2026);
        result = runMarkovChain('a', EXAMPLE_TRANSITIONS, 5000, rng::nextDouble);
        int total = 0;
        for (int count : result.values()) {
            total += count;
        }
        boolean ok = total == 5000 && java.util.Set.of('a', 'b', 'c').containsAll(result.keySet()) && result.get('a') >= 1;
        check(5, ok, "seeded 5000-step run: counts sum to 5000, states within the chain | Got: " + result);

        boolean raised = false;
        try {
            runMarkovChain('a', List.of(new Transition<>('a', 'a', 0.5)), 3);
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(6, raised, "probabilities don't sum to 1 raises IllegalArgumentException");

        raised = false;
        try {
            runMarkovChain('a', List.of(new Transition<>('a', 'z', 1.0)), 3, () -> 0.1);
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(7, raised, "dead-end state raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
