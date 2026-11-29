/*
 * This problem was asked by PagerDuty.
 *
 * Given a positive integer N, find the smallest number of steps it will take
 * to reach 1.
 *
 * There are two kinds of permitted steps:
 *
 * You may decrement N to N - 1.
 * If a * b = N, you may decrement N to the larger of a and b.
 * For example, given 100, you can reach 1 in five steps with the following
 * route: 100 -> 10 -> 9 -> 3 -> 2 -> 1
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class MinStepsToOne {

    private MinStepsToOne() {
    }

    /**
     * Dynamic programming over 1..n. steps[m] is the fewest steps to get from
     * m down to 1, with steps[1] = 0. From m the allowed moves are m - 1, and
     * for every factorisation m = a * b with 2 &lt;= a &lt;= b, the move to b.
     * Because every move goes to a SMALLER number, each steps[m] depends only
     * on values below m, so the table can be filled in increasing order. It
     * is done as a "push": when m is final, it improves every number
     * t = m * a (a from 2 to m) that can step down to it. Each m has at
     * most min(m, n / m) multiples to update, O(n log n) work overall.
     *
     * <p>A factor of 1 is not a real move (it would go from m to m) and is
     * ignored. Returns the list of values visited, from n down to 1, so its
     * size minus one is the number of steps. Where several routes are
     * equally short, one of them is returned: for 100 it is
     * [100, 10, 5, 4, 2, 1], which has the same five steps as the prompt's
     * route [100, 10, 9, 3, 2, 1] (10 -> 5 and 5 -> 4 instead of 10 -> 9 and
     * 9 -> 3). n must be a positive integer, otherwise {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static List<Integer> shortestRoute(int n) {
        if (n < 1) {
            throw new IllegalArgumentException("n must be a positive integer");
        }
        int[] steps = new int[n + 1];
        Arrays.fill(steps, Integer.MAX_VALUE);
        int[] nextValue = new int[n + 1];
        steps[1] = 0;
        for (int m = 1; m <= n; m++) {
            if (m > 1 && steps[m - 1] + 1 < steps[m]) {
                steps[m] = steps[m - 1] + 1;
                nextValue[m] = m - 1;
            }
            for (long a = 2; a <= m && (long) m * a <= n; a++) {
                int target = (int) (m * a);
                if (steps[m] + 1 < steps[target]) {
                    steps[target] = steps[m] + 1;
                    nextValue[target] = m;
                }
            }
        }
        List<Integer> route = new ArrayList<>();
        route.add(n);
        while (route.get(route.size() - 1) != 1) {
            route.add(nextValue[route.get(route.size() - 1)]);
        }
        return route;
    }

    /**
     * The number of steps the prompt asks for.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(n)
     */
    public static int minStepsToOne(int n) {
        return shortestRoute(n).size() - 1;
    }

    /** Independent oracle: breadth-first search from n over the moves, looking at every divisor pair. */
    public static int minStepsByBfs(int n) {
        Map<Integer, Integer> distance = new HashMap<>();
        distance.put(n, 0);
        Deque<Integer> queue = new ArrayDeque<>();
        queue.add(n);
        while (!queue.isEmpty()) {
            int current = queue.poll();
            if (current == 1) {
                return distance.get(1);
            }
            List<Integer> moves = new ArrayList<>();
            if (current > 1) {
                moves.add(current - 1);
            }
            for (int a = 2; (long) a * a <= current; a++) {
                if (current % a == 0) {
                    moves.add(Math.max(a, current / a));
                }
            }
            for (int next : moves) {
                if (!distance.containsKey(next)) {
                    distance.put(next, distance.get(current) + 1);
                    queue.add(next);
                }
            }
        }
        return distance.get(1);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** True if every consecutive pair of the route is a permitted step and the route ends at 1. */
    private static boolean legal(List<Integer> route) {
        for (int i = 0; i + 1 < route.size(); i++) {
            int x = route.get(i);
            int y = route.get(i + 1);
            boolean byFactor = false;
            for (int a = 2; a < x; a++) {
                if (x % a == 0 && Math.max(a, x / a) == y) {
                    byFactor = true;
                    break;
                }
            }
            if (y != x - 1 && !byFactor) {
                return false;
            }
        }
        return route.get(route.size() - 1) == 1;
    }

    public static void main(String[] args) {
        List<Integer> route = shortestRoute(100);
        check(1, route.equals(List.of(100, 10, 5, 4, 2, 1)),
                "prompt example: 100 reaches 1 in five steps (a different route from the prompt's, equally short) | Got: " + route);

        check(2, legal(route) && route.get(0) == 100, "the route returned uses only permitted steps");
        check(3, legal(List.of(100, 10, 9, 3, 2, 1)) && !legal(List.of(100, 50, 1)),
                "sanity check of the legality test itself (the prompt's route is legal; 100 -> 50 -> 1 is not)");

        int[][] testCases = {{1, 0}, {2, 1}, {3, 2}, {4, 2}, {5, 3}, {6, 3}, {9, 3}, {10, 4}, {100, 5}};
        int testNumber = 3;
        for (int[] tc : testCases) {
            testNumber++;
            int result = minStepsToOne(tc[0]);
            int bfs = minStepsByBfs(tc[0]);
            check(testNumber, result == tc[1] && tc[1] == bfs,
                    "N=" + tc[0] + " | Expected: " + tc[1] + ", Got: " + result + ", BFS: " + bfs);
        }

        testNumber++;
        List<Integer> bad = new ArrayList<>();
        for (int n = 1; n <= 800; n++) {
            if (minStepsToOne(n) != minStepsByBfs(n) || !legal(shortestRoute(n))) {
                bad.add(n);
            }
        }
        check(testNumber, bad.isEmpty(), "every N from 1 to 800 matches breadth-first search and gives a legal route | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        testNumber++;
        Random rng = new Random(133);
        bad = new ArrayList<>();
        for (int i = 0; i < 40; i++) {
            int n = 801 + rng.nextInt(20_000 - 801 + 1);
            if (minStepsToOne(n) != minStepsByBfs(n)) {
                bad.add(n);
            }
        }
        check(testNumber, bad.isEmpty(), "40 seeded random N up to 20000 match breadth-first search | Bad: "
                + bad.subList(0, Math.min(3, bad.size())));

        testNumber++;
        route = shortestRoute(200_000);
        check(testNumber, legal(route) && route.size() - 1 == minStepsByBfs(200_000),
                "N = 200000: " + (route.size() - 1) + " steps, legal, and equal to the BFS answer");

        testNumber++;
        // Python also rejects 2.5 and "7"; those wrong types cannot be expressed in Java, so extreme ints stand in.
        List<Integer> accepted = new ArrayList<>();
        for (int badInput : new int[]{0, -4, Integer.MIN_VALUE}) {
            try {
                shortestRoute(badInput);
                accepted.add(badInput);
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(testNumber, accepted.isEmpty(), "zero and negative input raise IllegalArgumentException | Accepted: " + accepted);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
