/*
 * This problem was asked by Adobe.
 *
 * You are given a tree with an even number of nodes. Consider each connection
 * between a parent and child node to be an "edge". You would like to remove
 * some of these edges, such that the disconnected subtrees that remain each
 * have an even number of nodes.
 *
 * For example, suppose your input was the following tree:
 *
 *    1
 *   / \
 *  2   3
 *     / \
 *    4   5
 *  / | \
 * 6  7  8
 *
 * In this case, removing the edge (3, 4) satisfies our requirement.
 *
 * Write a function that returns the maximum number of edges you can remove
 * while still satisfying this requirement.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class EvenTreeMaxEdges {

    private EvenTreeMaxEdges() {
    }

    /** Tree node with any number of children (the prompt's node 4 has three). */
    public static final class Node {
        public final int val;
        public final List<Node> children;

        public Node(int val, List<Node> children) {
            this.val = val;
            this.children = new ArrayList<>(children);
        }

        public Node(int val) {
            this(val, List.of());
        }
    }

    /**
     * Removing the edge between a node and its parent cuts off that node's entire subtree, so the piece is even
     * exactly when the subtree size is even. The remaining part is then even too (the total is even), and the
     * argument repeats inside each piece. So an edge may be removed exactly when the subtree below it has an even
     * number of nodes, and ALL such edges can be removed together: every piece left is the subtree of an "even"
     * node minus the subtrees of the even nodes beneath it, which is even minus even. The answer is therefore the
     * number of non-root nodes with an even subtree size.
     *
     * <p>Subtree sizes come from one iterative post-order pass. Throws {@link IllegalArgumentException} if the
     * tree has an odd number of nodes (no valid removal exists at all). An empty tree (null) has 0 removable
     * edges.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static int maxRemovableEdges(Node root) {
        if (root == null) {
            return 0;
        }
        List<Node> order = new ArrayList<>();
        Deque<Node> stack = new ArrayDeque<>();
        stack.push(root);
        while (!stack.isEmpty()) {
            Node node = stack.pop();
            order.add(node);
            for (Node child : node.children) {
                stack.push(child);
            }
        }
        Map<Node, Integer> size = new IdentityHashMap<>();
        for (int i = order.size() - 1; i >= 0; i--) {                    // children before parents
            Node node = order.get(i);
            int total = 1;
            for (Node child : node.children) {
                total += size.get(child);
            }
            size.put(node, total);
        }
        if (size.get(root) % 2 != 0) {
            throw new IllegalArgumentException("the tree must have an even number of nodes");
        }
        int count = 0;
        for (Node node : order) {
            if (node != root && size.get(node) % 2 == 0) {
                count++;
            }
        }
        return count;
    }

    /**
     * Independent oracle for small trees: try every subset of edges to remove and keep the biggest one for which
     * every remaining piece has an even number of nodes.
     */
    public static int maxRemovableEdgesBySubsets(Node root) {
        List<Node> nodes = new ArrayList<>();
        List<Node[]> edges = new ArrayList<>();
        Deque<Node> stack = new ArrayDeque<>();
        if (root != null) {
            stack.push(root);
        }
        while (!stack.isEmpty()) {
            Node node = stack.pop();
            nodes.add(node);
            for (Node child : node.children) {
                edges.add(new Node[]{node, child});
                stack.push(child);
            }
        }
        if (nodes.size() % 2 != 0) {
            throw new IllegalArgumentException("odd");
        }
        Map<Node, Integer> index = new IdentityHashMap<>();
        for (int i = 0; i < nodes.size(); i++) {
            index.put(nodes.get(i), i);
        }
        int best = 0;
        for (long mask = 0; mask < (1L << edges.size()); mask++) {
            int[] parent = new int[nodes.size()];
            for (int i = 0; i < parent.length; i++) {
                parent[i] = i;
            }
            for (int i = 0; i < edges.size(); i++) {
                if ((mask >> i & 1) == 0) {                                // edge kept
                    parent[find(parent, index.get(edges.get(i)[0]))] = find(parent, index.get(edges.get(i)[1]));
                }
            }
            int[] pieces = new int[nodes.size()];
            for (int i = 0; i < nodes.size(); i++) {
                pieces[find(parent, i)]++;
            }
            boolean allEven = true;
            for (int count : pieces) {
                if (count % 2 != 0) {
                    allEven = false;
                    break;
                }
            }
            if (allEven) {
                best = Math.max(best, Long.bitCount(mask));
            }
        }
        return best;
    }

    private static int find(int[] parent, int x) {
        int current = x;
        while (parent[current] != current) {
            parent[current] = parent[parent[current]];
            current = parent[current];
        }
        return current;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Node randomTree(Random rng, int size) {
        List<Node> nodes = new ArrayList<>();
        nodes.add(new Node(0));
        for (int value = 1; value < size; value++) {
            Node child = new Node(value);
            nodes.get(rng.nextInt(nodes.size())).children.add(child);
            nodes.add(child);
        }
        return nodes.get(0);
    }

    public static void main(String[] args) {
        Node n6 = new Node(6);
        Node n7 = new Node(7);
        Node n8 = new Node(8);
        Node n4 = new Node(4, List.of(n6, n7, n8));
        Node n5 = new Node(5);
        Node n2 = new Node(2);
        Node n3 = new Node(3, List.of(n4, n5));
        Node root = new Node(1, List.of(n2, n3));
        int result = maxRemovableEdges(root);
        check(1, result == 2 && maxRemovableEdgesBySubsets(root) == 2,
                "prompt tree: the edges (3, 4) AND (1, 3) can both go (the prompt only mentions the first) | Expected: 2, Got: "
                        + result);

        check(2, maxRemovableEdges(new Node(1, List.of(new Node(2)))) == 0,
                "two nodes: the single edge would leave two odd pieces");
        check(3, maxRemovableEdges(null) == 0, "empty tree");

        Node path = new Node(1, List.of(new Node(2, List.of(new Node(3, List.of(new Node(4)))))));
        check(4, maxRemovableEdges(path) == 1 && maxRemovableEdgesBySubsets(path) == 1,
                "a path of four: cut it in the middle");

        List<Node> leaves = new ArrayList<>();
        for (int i = 1; i <= 5; i++) {
            leaves.add(new Node(i));
        }
        Node star = new Node(0, leaves);
        check(5, maxRemovableEdges(star) == 0, "a star with five leaves (6 nodes): no edge leaves two even pieces");

        boolean rejected = false;
        try {
            maxRemovableEdges(new Node(1, List.of(new Node(2), new Node(3))));
        } catch (IllegalArgumentException e) {
            rejected = true;
        }
        check(6, rejected, "an odd number of nodes throws IllegalArgumentException");

        Random rng = new Random(151);
        int[] sizes = {2, 4, 6, 8, 10};
        List<Integer> bad = new ArrayList<>();
        int positive = 0;
        for (int round = 0; round < 300; round++) {
            Node tree = randomTree(rng, sizes[rng.nextInt(sizes.length)]);
            int got = maxRemovableEdges(tree);
            if (got > 0) {
                positive++;
            }
            if (got != maxRemovableEdgesBySubsets(tree)) {
                bad.add(got);
            }
        }
        check(7, bad.isEmpty() && positive > 100,
                "300 seeded random trees of 2-10 nodes match trying every subset of edges (" + positive
                        + " allow at least one removal) | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        Node deep = new Node(0);
        Node walker = deep;
        for (int value = 1; value < 100_000; value++) {
            Node next = new Node(value);
            walker.children.add(next);
            walker = next;
        }
        int deepResult = maxRemovableEdges(deep);
        check(8, deepResult == 49_999, "a 100000-node chain (no recursion): every second edge, 49999 of them | Got: "
                + deepResult);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
