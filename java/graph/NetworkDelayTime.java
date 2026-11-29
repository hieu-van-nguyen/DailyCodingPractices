/*
 * This problem was asked by Twitter.
 *
 * A network consists of nodes labeled 0 to N. You are given a list of edges
 * (a, b, t), describing the time t it takes for a message to be sent from
 * node a to node b. Whenever a node receives a message, it immediately
 * passes the message on to a neighboring node, if possible.
 *
 * Assuming all nodes are connected, determine how long it will take for
 * every node to receive a message that begins at node 0.
 *
 * For example, given N = 5, and the following edges:
 *
 * edges = [
 *     (0, 1, 5),
 *     (0, 2, 3),
 *     (0, 5, 4),
 *     (1, 3, 8),
 *     (2, 3, 1),
 *     (3, 5, 10),
 *     (3, 4, 5)
 * ]
 *
 * You should return 9, because propagating the message from 0 -> 2 -> 3 -> 4
 * will take that much time.
 *
 * (Java: each edge is an int[]{a, b, t}; the list of edges is an int[][].)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.PriorityQueue;
import java.util.Random;

public final class NetworkDelayTime {

    private NetworkDelayTime() {
    }

    private static final long INF = Long.MAX_VALUE;

    /**
     * A node hears the message at the length of the shortest path from node 0, because every node forwards it
     * immediately along all of its edges (the message travels all routes at once). So run Dijkstra from node 0
     * and the answer is the largest shortest-path distance: the moment the last node is reached.
     *
     * <p>Nodes are labelled 0..n inclusive (n + 1 nodes, as in the prompt, where N = 5 gives nodes 0 to 5).
     * Edges are directed ({@code {a, b, t}}, time t &gt;= 0); parallel edges are fine. Throws
     * {@link IllegalArgumentException} for a bad node label, a negative time, an edge that is not a triple, or if
     * some node can never receive the message (the prompt promises this does not happen). Distances are longs
     * (a sum of int times cannot overflow a long for fewer than 2^32 edges on a path).
     *
     * <p>Time Complexity: O(E log V)
     * <p>Space Complexity: O(V + E)
     */
    public static long networkDelayTime(int n, int[][] edges) {
        if (n < 0) {
            throw new IllegalArgumentException("n must not be negative");
        }
        List<List<int[]>> adjacency = new ArrayList<>();
        for (int i = 0; i <= n; i++) {
            adjacency.add(new ArrayList<>());
        }
        for (int[] edge : edges) {
            if (edge.length != 3) {
                throw new IllegalArgumentException("each edge must be {a, b, t}");
            }
            int a = edge[0];
            int b = edge[1];
            int t = edge[2];
            if (!(0 <= a && a <= n && 0 <= b && b <= n)) {
                throw new IllegalArgumentException("edge " + Arrays.toString(edge) + " uses a node outside 0.." + n);
            }
            if (t < 0) {
                throw new IllegalArgumentException("times must not be negative");
            }
            adjacency.get(a).add(new int[]{b, t});
        }

        long[] distance = new long[n + 1];
        Arrays.fill(distance, INF);
        distance[0] = 0;
        PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
        heap.add(new long[]{0, 0});
        while (!heap.isEmpty()) {
            long[] top = heap.poll();
            long d = top[0];
            int node = (int) top[1];
            if (d > distance[node]) {
                continue;
            }
            for (int[] next : adjacency.get(node)) {
                long candidate = d + next[1];
                if (candidate < distance[next[0]]) {
                    distance[next[0]] = candidate;
                    heap.add(new long[]{candidate, next[0]});
                }
            }
        }

        long slowest = 0;
        for (long d : distance) {
            slowest = Math.max(slowest, d);
        }
        if (slowest == INF) {
            throw new IllegalArgumentException("some node never receives the message");
        }
        return slowest;
    }

    /** Independent oracle: relax every edge n times (no heap, no adjacency lists). */
    public static long networkDelayTimeBellmanFord(int n, int[][] edges) {
        long[] distance = new long[n + 1];
        Arrays.fill(distance, INF);
        distance[0] = 0;
        for (int round = 0; round < n; round++) {
            for (int[] edge : edges) {
                if (distance[edge[0]] != INF && distance[edge[0]] + edge[2] < distance[edge[1]]) {
                    distance[edge[1]] = distance[edge[0]] + edge[2];
                }
            }
        }
        long slowest = 0;
        for (long d : distance) {
            slowest = Math.max(slowest, d);
        }
        if (slowest == INF) {
            throw new IllegalArgumentException("unreachable");
        }
        return slowest;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean raises(int n, int[][] edges) {
        try {
            networkDelayTime(n, edges);
            return false;
        } catch (IllegalArgumentException expected) {
            return true;
        }
    }

    public static void main(String[] args) {
        int[][] prompt = {{0, 1, 5}, {0, 2, 3}, {0, 5, 4}, {1, 3, 8}, {2, 3, 1}, {3, 5, 10}, {3, 4, 5}};
        long result = networkDelayTime(5, prompt);
        check(1, result == 9, "prompt example: 0 -> 2 -> 3 -> 4 | Expected: 9, Got: " + result);

        result = networkDelayTime(0, new int[][]{});
        check(2, result == 0, "a single node already has the message | Got: " + result);

        result = networkDelayTime(3, new int[][]{{0, 1, 2}, {1, 2, 2}, {2, 3, 2}});
        check(3, result == 6, "a chain adds up | Got: " + result);

        result = networkDelayTime(2, new int[][]{{0, 1, 10}, {0, 1, 3}, {1, 2, 1}});
        check(4, result == 4, "parallel edges use the faster one | Got: " + result);

        result = networkDelayTime(2, new int[][]{{0, 1, 10}, {0, 2, 1}, {2, 1, 2}});
        check(5, result == 3, "a longer route can be faster (0 -> 2 -> 1 = 3 beats 10) | Got: " + result);

        result = networkDelayTime(2, new int[][]{{0, 1, 0}, {1, 2, 0}});
        check(6, result == 0, "zero-time edges | Got: " + result);

        result = networkDelayTime(1, new int[][]{{0, 1, 4}, {1, 0, 100}});
        check(7, result == 4, "edges are directed; the return edge is irrelevant | Got: " + result);

        String[] names = {"node 2 unreachable", "edges only point towards node 0", "label outside 0..N", "negative time"};
        int[] ns = {2, 1, 1, 1};
        int[][][] badEdges = {{{0, 1, 1}}, {{1, 0, 1}}, {{0, 5, 1}}, {{0, 1, -1}}};
        for (int i = 0; i < names.length; i++) {
            check(8 + i, raises(ns[i], badEdges[i]), names[i] + " raises IllegalArgumentException");
        }

        Random rng = new Random(97);
        int bad = 0;
        int reachable = 0;
        int unreachable = 0;
        for (int round = 0; round < 600; round++) {
            int n = rng.nextInt(8);
            int[][] edges = new int[rng.nextInt(15)][];
            for (int i = 0; i < edges.length; i++) {
                edges[i] = new int[]{rng.nextInt(n + 1), rng.nextInt(n + 1), rng.nextInt(10)};
            }
            long[] outcomes = new long[2];
            for (int f = 0; f < 2; f++) {
                try {
                    outcomes[f] = f == 0 ? networkDelayTime(n, edges) : networkDelayTimeBellmanFord(n, edges);
                } catch (IllegalArgumentException e) {
                    outcomes[f] = -1;
                }
            }
            if (outcomes[0] != -1) {
                reachable++;
            } else {
                unreachable++;
            }
            if (outcomes[0] != outcomes[1]) {
                bad++;
            }
        }
        check(12, bad == 0 && reachable > 50 && unreachable > 50,
                "600 seeded random directed graphs match Bellman-Ford, including which are unreachable (" + reachable
                        + " reachable, " + unreachable + " not) | Bad: " + bad);

        // Python-free extra: times near the int limit must not overflow when summed along a path.
        long big = networkDelayTime(2, new int[][]{{0, 1, Integer.MAX_VALUE}, {1, 2, Integer.MAX_VALUE}});
        check(13, big == 2L * Integer.MAX_VALUE, "path sums beyond int range are exact (long distances) | Got: " + big);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
