/*
 * This problem was asked by Uber.
 *
 * Given a tree where each edge has a weight, compute the length of the
 * longest path in the tree.
 *
 * For example, given the following tree:
 *
 *    a
 *   /|\
 *  b c d
 *     / \
 *    e   f
 *   / \
 *  g   h
 *
 * and the weights: a-b: 3, a-c: 5, a-d: 8, d-e: 2, d-f: 4, e-g: 1, e-h: 1,
 * the longest path would be c -> a -> d -> f, with a length of 17.
 *
 * The path does not have to pass through the root, and each node can have
 * any amount of children
 *
 * (Unlike `MaxPathSumTwoNodes.java`, this tree is n-ary and the weights
 * sit on the edges, not the nodes.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;

public final class LongestWeightedPath {

    private LongestWeightedPath() {
    }

    /** An n-ary tree node; each child hangs off an edge with a weight. */
    public static final class Node {
        public final String name;
        public final List<Edge> children = new ArrayList<>();    // (child node, edge weight) pairs

        public Node(String name) {
            this.name = name;
        }

        public Node add(Node child, long weight) {
            children.add(new Edge(child, weight));
            return this;
        }
    }

    /** A weighted edge to a child node. */
    public record Edge(Node child, long weight) {
    }

    /** A (parent, child, weight) triple used by {@link #build}. */
    public record EdgeSpec(String parent, String child, long weight) {
    }

    /**
     * The longest path in a tree bends at exactly one "top" node, where it joins the two deepest branches hanging
     * below that node. So for each node, compute the longest downward path from it, and consider
     * (largest branch + second-largest branch) as a candidate for the global answer, where a branch's length is its
     * edge weight plus the child's own longest downward path. The best candidate over all nodes is the answer.
     *
     * <p>Edge weights must be non-negative (with negative weights the longest path may be a single node, which this
     * does not model); a negative weight throws {@link IllegalArgumentException}. An empty tree (null) or a single
     * node has length 0. Iterative post-order, so deep trees don't overflow the stack. Lengths are kept in longs
     * and summed with {@code Math.addExact}, so an overflow throws {@link ArithmeticException} instead of
     * wrapping.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static long longestPath(Node root) {
        if (root == null) {
            return 0;
        }

        Map<Node, Long> down = new IdentityHashMap<>();     // node -> longest downward path starting at it
        long best = 0;
        List<Node> order = new ArrayList<>();
        Deque<Node> stack = new ArrayDeque<>();
        stack.push(root);
        while (!stack.isEmpty()) {
            Node node = stack.pop();
            order.add(node);
            for (Edge edge : node.children) {
                if (edge.weight() < 0) {
                    throw new IllegalArgumentException("edge weights must be non-negative");
                }
                stack.push(edge.child());
            }
        }

        for (int i = order.size() - 1; i >= 0; i--) {         // children are processed before parents
            Node node = order.get(i);
            long largest = 0;
            long second = 0;
            for (Edge edge : node.children) {
                long branch = Math.addExact(edge.weight(), down.get(edge.child()));
                if (branch > largest) {
                    second = largest;
                    largest = branch;
                } else if (branch > second) {
                    second = branch;
                }
            }
            down.put(node, largest);
            best = Math.max(best, Math.addExact(largest, second));
        }
        return best;
    }

    /** Builds a tree from (parent, child, weight) triples. */
    public static Node build(List<EdgeSpec> edges, String rootName) {
        Map<String, Node> nodes = new HashMap<>();
        nodes.put(rootName, new Node(rootName));
        for (EdgeSpec edge : edges) {
            nodes.computeIfAbsent(edge.child(), Node::new);
            nodes.get(edge.parent()).add(nodes.get(edge.child()), edge.weight());
        }
        return nodes.get(rootName);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static EdgeSpec e(String parent, String child, long weight) {
        return new EdgeSpec(parent, child, weight);
    }

    public static void main(String[] args) {
        List<EdgeSpec> promptEdges = List.of(e("a", "b", 3), e("a", "c", 5), e("a", "d", 8), e("d", "e", 2),
                e("d", "f", 4), e("e", "g", 1), e("e", "h", 1));
        long result = longestPath(build(promptEdges, "a"));
        check(1, result == 17, "prompt example (c -> a -> d -> f) | Expected: 17, Got: " + result);

        result = longestPath(build(List.of(e("a", "b", 6)), "a"));
        check(2, result == 6, "single edge | Expected: 6, Got: " + result);

        check(3, longestPath(new Node("x")) == 0, "single node | Expected: 0");
        check(4, longestPath(null) == 0, "empty tree | Expected: 0");

        // The best path bends at a deep node and never touches the root: p and q hang below y with heavy edges,
        // while the root's own branches are tiny.
        List<EdgeSpec> deepEdges = List.of(e("r", "x", 1), e("x", "y", 1), e("y", "p", 10), e("y", "q", 10),
                e("r", "z", 1));
        result = longestPath(build(deepEdges, "r"));
        check(5, result == 20, "path that bends below the root (p-y-q) | Expected: 20, Got: " + result);

        // A plain chain: the whole chain is the path.
        List<EdgeSpec> chain = List.of(e("a", "b", 2), e("b", "c", 3), e("c", "d", 4));
        result = longestPath(build(chain, "a"));
        check(6, result == 9, "chain | Expected: 9, Got: " + result);

        // A star: the two heaviest spokes win.
        List<EdgeSpec> star = List.of(e("hub", "s1", 4), e("hub", "s2", 9), e("hub", "s3", 7), e("hub", "s4", 1));
        result = longestPath(build(star, "hub"));
        check(7, result == 16, "star graph: two heaviest spokes | Expected: 16, Got: " + result);

        try {
            longestPath(build(List.of(e("a", "b", -1)), "a"));
            check(8, false, "negative weight | Expected: IllegalArgumentException, Got: no exception");
        } catch (IllegalArgumentException ex) {
            check(8, true, "negative weight raises IllegalArgumentException");
        }

        // Deep tree (10,000-node chain) must not overflow the stack.
        List<EdgeSpec> longChain = new ArrayList<>();
        for (int i = 0; i < 10000; i++) {
            longChain.add(e(String.valueOf(i), String.valueOf(i + 1), 1));
        }
        result = longestPath(build(longChain, "0"));
        check(9, result == 10000, "10,000-edge chain works without recursion | Expected: 10000, Got: " + result);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
