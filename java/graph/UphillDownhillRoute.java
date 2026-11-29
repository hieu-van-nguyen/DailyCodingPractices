/*
 * This problem was asked by Square.
 *
 * A competitive runner would like to create a route that starts and ends at
 * his house, with the condition that the route goes entirely uphill at first,
 * and then entirely downhill.
 *
 * Given a dictionary of places of the form {location: elevation}, and a
 * dictionary mapping paths between some of these locations to their
 * corresponding distances, find the length of the shortest route satisfying
 * the condition above. Assume the runner's home is location 0.
 *
 * For example, suppose you are given the following input (in Java, a
 * Map<Integer, Integer> of elevations and a Map<Segment, Long> of paths,
 * where Segment(a, b) is the run from a to b):
 *
 * elevations = {0: 5, 1: 25, 2: 15, 3: 20, 4: 10}
 * paths = {
 *     (0, 1): 10,
 *     (0, 2): 8,
 *     (0, 3): 15,
 *     (1, 3): 12,
 *     (2, 4): 10,
 *     (3, 4): 5,
 *     (3, 0): 17,
 *     (4, 0): 10
 * }
 *
 * In this case, the shortest valid path would be 0 -> 2 -> 4 -> 0, with a
 * distance of 28.
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.PriorityQueue;

public final class UphillDownhillRoute {

    private UphillDownhillRoute() {
    }

    /** A directed path from one place to another: the run from {@code from} to {@code to}. */
    public record Segment(int from, int to) {
    }

    private record Leg(int to, long length) {
    }

    private static Map<Integer, Long> shortestDistances(int source, Map<Integer, List<Leg>> adjacency) {
        Map<Integer, Long> distance = new HashMap<>();
        distance.put(source, 0L);
        PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> x[0] != y[0] ? Long.compare(x[0], y[0])
                : Long.compare(x[1], y[1]));
        heap.add(new long[]{0, source});
        while (!heap.isEmpty()) {
            long[] top = heap.poll();
            long d = top[0];
            int node = (int) top[1];
            if (d > distance.get(node)) {
                continue;
            }
            for (Leg leg : adjacency.getOrDefault(node, List.of())) {
                long candidate = Math.addExact(d, leg.length());
                Long known = distance.get(leg.to());
                if (known == null || candidate < known) {
                    distance.put(leg.to(), candidate);
                    heap.add(new long[]{candidate, leg.to()});
                }
            }
        }
        return distance;
    }

    private static int elevation(Map<Integer, Integer> elevations, int place) {
        Integer value = elevations.get(place);
        if (value == null) {
            throw new NoSuchElementException("no elevation for place " + place);
        }
        return value;
    }

    /**
     * A route is an uphill climb from home to a turning point t followed by a descent from t back home. The two
     * halves do not interact, so the best route through t costs
     * (shortest all-uphill path home to t) + (shortest all-downhill path t to home), and the answer is the
     * minimum over every turning point t other than home. Each half is a Dijkstra search:
     * <ul>
     * <li>climb: from home, using only paths that go to a strictly higher place;</li>
     * <li>descent: from home on the REVERSED downhill paths (an edge u to v that loses height becomes v to u),
     * which gives the distance of every place's descent to home.</li>
     * </ul>
     * Paths are directed, Segment(a, b) meaning the run from a to b, and a path between places at the same
     * elevation is neither uphill nor downhill, so it is never used. A route needs at least one climbing leg, so
     * home itself is not a valid turning point. Places may be revisited if that is shorter (the prompt does not
     * forbid it).
     *
     * <p>A negative path length raises {@link IllegalArgumentException}; a path endpoint without an elevation
     * raises {@link NoSuchElementException}. Lengths are longs and sums use {@code Math.addExact}
     * ({@link ArithmeticException} on overflow).
     *
     * <p>Returns the length of the shortest valid route, or null if none exists.
     *
     * <p>Time Complexity: O(E log V)
     * <p>Space Complexity: O(V + E)
     */
    public static Long shortestUphillDownhillRoute(Map<Integer, Integer> elevations, Map<Segment, Long> paths,
                                                   int home) {
        Map<Integer, List<Leg>> uphill = new HashMap<>();
        Map<Integer, List<Leg>> downhillReversed = new HashMap<>();
        for (Map.Entry<Segment, Long> entry : paths.entrySet()) {
            int a = entry.getKey().from();
            int b = entry.getKey().to();
            long length = entry.getValue();
            if (length < 0) {
                throw new IllegalArgumentException("path lengths must not be negative");
            }
            int elevationB = elevation(elevations, b);
            int elevationA = elevation(elevations, a);
            if (elevationB > elevationA) {
                uphill.computeIfAbsent(a, k -> new ArrayList<>()).add(new Leg(b, length));
            } else if (elevationB < elevationA) {
                downhillReversed.computeIfAbsent(b, k -> new ArrayList<>()).add(new Leg(a, length));
            }
        }

        Map<Integer, Long> climb = shortestDistances(home, uphill);
        Map<Integer, Long> descent = shortestDistances(home, downhillReversed);
        Long best = null;
        for (Map.Entry<Integer, Long> entry : climb.entrySet()) {
            int t = entry.getKey();
            if (t != home && descent.containsKey(t)) {
                long total = Math.addExact(entry.getValue(), descent.get(t));
                if (best == null || total < best) {
                    best = total;
                }
            }
        }
        return best;
    }

    /** Same as {@link #shortestUphillDownhillRoute(Map, Map, int)} with home = location 0. */
    public static Long shortestUphillDownhillRoute(Map<Integer, Integer> elevations, Map<Segment, Long> paths) {
        return shortestUphillDownhillRoute(elevations, paths, 0);
    }

    /**
     * Independent oracle: depth-first enumeration of every walk that climbs and then descends, recording each
     * arrival back home. Elevation strictly changes along every step of a phase, so each walk is finite.
     */
    public static Long shortestUphillDownhillRouteByEnumeration(Map<Integer, Integer> elevations,
                                                                Map<Segment, Long> paths, int home) {
        Map<Integer, List<Leg>> outgoing = new HashMap<>();
        for (Map.Entry<Segment, Long> entry : paths.entrySet()) {
            outgoing.computeIfAbsent(entry.getKey().from(), k -> new ArrayList<>())
                    .add(new Leg(entry.getKey().to(), entry.getValue()));
        }
        Long[] best = {null};
        walk(elevations, outgoing, home, home, 0, true, 0, best);
        return best[0];
    }

    public static Long shortestUphillDownhillRouteByEnumeration(Map<Integer, Integer> elevations,
                                                                Map<Segment, Long> paths) {
        return shortestUphillDownhillRouteByEnumeration(elevations, paths, 0);
    }

    private static void walk(Map<Integer, Integer> elevations, Map<Integer, List<Leg>> outgoing, int home,
                             int place, long travelled, boolean climbing, int edges, Long[] best) {
        if (!climbing && place == home && edges > 0) {
            if (best[0] == null || travelled < best[0]) {
                best[0] = travelled;
            }
            return;
        }
        for (Leg leg : outgoing.getOrDefault(place, List.of())) {
            int here = elevation(elevations, place);
            int there = elevation(elevations, leg.to());
            if (there > here && climbing) {
                walk(elevations, outgoing, home, leg.to(), travelled + leg.length(), true, edges + 1, best);
            } else if (there < here && edges > 0) {
                walk(elevations, outgoing, home, leg.to(), travelled + leg.length(), false, edges + 1, best);
            }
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

    /** Elevations of places 0, 1, 2, ... in order. */
    private static Map<Integer, Integer> elev(int... values) {
        Map<Integer, Integer> map = new LinkedHashMap<>();
        for (int i = 0; i < values.length; i++) {
            map.put(i, values[i]);
        }
        return map;
    }

    /** Paths from triples {from, to, length}. */
    private static Map<Segment, Long> paths(long[]... triples) {
        Map<Segment, Long> map = new LinkedHashMap<>();
        for (long[] t : triples) {
            map.put(new Segment((int) t[0], (int) t[1]), t[2]);
        }
        return map;
    }

    private static long[] p(long from, long to, long length) {
        return new long[]{from, to, length};
    }

    public static void main(String[] args) {
        Map<Integer, Integer> elevations = elev(5, 25, 15, 20, 10);
        Map<Segment, Long> prompt = paths(p(0, 1, 10), p(0, 2, 8), p(0, 3, 15), p(1, 3, 12), p(2, 4, 10), p(3, 4, 5),
                p(3, 0, 17), p(4, 0, 10));
        Long result = shortestUphillDownhillRoute(elevations, prompt);
        check(1, Long.valueOf(28).equals(result), "prompt example: 0 -> 2 -> 4 -> 0 | Expected: 28, Got: " + result);

        result = shortestUphillDownhillRoute(elevations, paths(p(0, 1, 10), p(1, 3, 12), p(3, 0, 17)));
        check(2, Long.valueOf(39).equals(result),
                "only the route 0 -> 1 -> 3 -> 0 (up, down, down) exists | Expected: 39, Got: " + result);

        result = shortestUphillDownhillRoute(elev(5, 9), paths(p(0, 1, 4), p(1, 0, 6)));
        check(3, Long.valueOf(10).equals(result), "up to one place and straight back | Got: " + result);

        result = shortestUphillDownhillRoute(elev(5, 9), paths(p(0, 1, 4)));
        check(4, result == null, "no way back | Got: " + result);

        result = shortestUphillDownhillRoute(elev(5, 9), paths(p(1, 0, 4)));
        check(5, result == null, "no way up | Got: " + result);

        result = shortestUphillDownhillRoute(elev(5, 5), paths(p(0, 1, 1), p(1, 0, 1)));
        check(6, result == null, "paths between equal elevations are neither up nor down | Got: " + result);

        result = shortestUphillDownhillRoute(elev(5), paths());
        check(7, result == null, "home alone: no route (a route needs a climb) | Got: " + result);

        // Up 0 -> 1 -> 2 (cost 1 + 1), down 2 -> 0 directly (cost 10) = 12; or turn at 1: up 1, down 1 -> 0 (cost 3) = 4.
        result = shortestUphillDownhillRoute(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 0, 10), p(1, 0, 3)));
        check(8, Long.valueOf(4).equals(result), "the best turning point is not the highest place | Got: " + result);

        // The climb and the descent may pass through the same middle place.
        result = shortestUphillDownhillRoute(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 1, 1), p(1, 0, 1)));
        check(9, Long.valueOf(2).equals(result), "up 0 -> 1 and straight back down | Got: " + result);

        boolean raised = false;
        try {
            shortestUphillDownhillRoute(elev(1, 2), paths(p(0, 1, -1)));
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(10, raised, "a negative path length raises IllegalArgumentException");

        java.util.Random rng = new java.util.Random(114);
        int bad = 0;
        int found = 0;
        int missing = 0;
        for (int round = 0; round < 1500; round++) {
            int n = 1 + rng.nextInt(7);
            Map<Integer, Integer> elev = new LinkedHashMap<>();
            for (int i = 0; i < n; i++) {
                elev.put(i, rng.nextInt(7));
            }
            Map<Segment, Long> data = new LinkedHashMap<>();
            int count = rng.nextInt(15);
            for (int i = 0; i < count; i++) {
                int a = rng.nextInt(n);
                int b = rng.nextInt(n);
                if (a != b) {
                    data.put(new Segment(a, b), (long) (1 + rng.nextInt(9)));
                }
            }
            Long fast = shortestUphillDownhillRoute(elev, data);
            if (fast != null) {
                found++;
            } else {
                missing++;
            }
            Long oracle = shortestUphillDownhillRouteByEnumeration(elev, data);
            if (fast == null ? oracle != null : !fast.equals(oracle)) {
                bad++;
            }
        }
        check(11, bad == 0 && found > 100 && missing > 100,
                "1500 seeded random maps match enumerating every up-then-down walk (" + found + " with a route, "
                        + missing + " without) | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
