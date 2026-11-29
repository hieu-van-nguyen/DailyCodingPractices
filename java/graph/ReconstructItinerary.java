/*
 * This problem was asked by Facebook.
 *
 * Given an unordered list of flights taken by someone, each represented as
 * (origin, destination) pairs, and a starting airport, compute the
 * person's itinerary. If no such itinerary exists, return null. If there
 * are multiple possible itineraries, return the lexicographically smallest
 * one. All flights must be used in the itinerary.
 *
 * For example, given the list of flights
 * [('SFO', 'HKO'), ('YYZ', 'SFO'), ('YUL', 'YYZ'), ('HKO', 'ORD')] and
 * starting airport 'YUL', you should return the list
 * ['YUL', 'YYZ', 'SFO', 'HKO', 'ORD'].
 *
 * Given the list of flights [('SFO', 'COM'), ('COM', 'YYZ')] and starting
 * airport 'COM', you should return null.
 *
 * Given the list of flights
 * [('A', 'B'), ('A', 'C'), ('B', 'C'), ('C', 'A')] and starting airport
 * 'A', you should return the list ['A', 'B', 'C', 'A', 'C'] even though
 * ['A', 'C', 'A', 'B', 'C'] is also a valid itinerary. However, the first
 * one is lexicographically smaller.
 *
 * (Java: each flight is a String[]{origin, destination}.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;

public final class ReconstructItinerary {

    private ReconstructItinerary() {
    }

    /**
     * This is an Eulerian-path problem: use every edge (flight) exactly once. Hierholzer's algorithm builds such
     * a path by repeatedly following unused edges until stuck, then backtracking; a node is appended to the route
     * only once it has no unused outgoing edges left, which -- after reversing -- produces a valid Eulerian path.
     * Using a min-heap of destinations per airport (instead of a plain list) makes the algorithm always explore
     * the lexicographically smallest next hop first, which yields the lexicographically smallest overall route
     * among all valid Eulerian paths. The walk uses an explicit stack, so very long itineraries do not overflow
     * the call stack.
     *
     * <p>Returns null if no itinerary uses every flight.
     *
     * <p>Time Complexity: O(E log E), where E is the number of flights
     * <p>Space Complexity: O(E)
     */
    public static List<String> findItinerary(String[][] flights, String start) {
        Map<String, PriorityQueue<String>> graph = new HashMap<>();
        for (String[] flight : flights) {
            graph.computeIfAbsent(flight[0], k -> new PriorityQueue<>()).add(flight[1]);
        }

        List<String> route = new ArrayList<>();
        Deque<String> stack = new ArrayDeque<>();
        stack.push(start);
        while (!stack.isEmpty()) {
            PriorityQueue<String> next = graph.get(stack.peek());
            if (next != null && !next.isEmpty()) {
                stack.push(next.poll());
            } else {
                route.add(stack.pop());
            }
        }
        Collections.reverse(route);

        if (route.size() != flights.length + 1) {
            return null;
        }
        return route;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String[] f(String origin, String destination) {
        return new String[]{origin, destination};
    }

    public static void main(String[] args) {
        String[][][] flightLists = {
            {f("SFO", "HKO"), f("YYZ", "SFO"), f("YUL", "YYZ"), f("HKO", "ORD")},
            {f("SFO", "COM"), f("COM", "YYZ")},
            {f("A", "B"), f("A", "C"), f("B", "C"), f("C", "A")},
            {},   // no flights at all -- itinerary is just the start
        };
        String[] starts = {"YUL", "COM", "A", "X"};
        List<List<String>> expecteds = Arrays.asList(
            List.of("YUL", "YYZ", "SFO", "HKO", "ORD"),
            null,
            List.of("A", "B", "C", "A", "C"),
            List.of("X"));

        int number = 0;
        for (int i = 0; i < flightLists.length; i++) {
            number++;
            List<String> result = findItinerary(flightLists[i], starts[i]);
            boolean ok = result == null ? expecteds.get(i) == null : result.equals(expecteds.get(i));
            check(number, ok, "flights=" + Arrays.deepToString(flightLists[i]) + ", start=" + starts[i]
                    + " | Expected: " + expecteds.get(i) + ", Got: " + result);
        }

        // Extra: a 100000-flight chain (deep for a recursive solution) and a 100000-flight out-and-back route.
        number++;
        String[][] chain = new String[100_000][];
        for (int i = 0; i < chain.length; i++) {
            chain[i] = f("N" + i, "N" + (i + 1));
        }
        List<String> chainRoute = findItinerary(chain, "N0");
        check(number, chainRoute != null && chainRoute.size() == 100_001 && chainRoute.get(100_000).equals("N100000"),
                "a 100000-flight chain is handled without recursion");

        number++;
        check(number, findItinerary(new String[][]{f("A", "B"), f("B", "A")}, "A").equals(List.of("A", "B", "A"))
                        && findItinerary(new String[][]{f("A", "B"), f("C", "D")}, "A") == null,
                "a round trip works; flights that cannot all be used (disconnected) give null");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
