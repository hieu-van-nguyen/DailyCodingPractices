/*
 * This problem was asked by Morgan Stanley.
 *
 * In Ancient Greece, it was common to write text with the first line going
 * left to right, the second line going right to left, and continuing to go
 * back and forth. This style was called "boustrophedon".
 *
 * Given a binary tree, write an algorithm to print the nodes in
 * boustrophedon order.
 *
 * For example, given the following tree:
 *
 *        1
 *     /     \
 *   2         3
 *  / \       / \
 * 4   5     6   7
 *
 * You should return [1, 3, 2, 4, 5, 6, 7]
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.TreeMap;

public final class BoustrophedonTraversal {

    private BoustrophedonTraversal() {
    }

    public static final class Node {
        public final int val;
        public final Node left;
        public final Node right;

        public Node(int val) {
            this(val, null, null);
        }

        public Node(int val, Node left, Node right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }
    }

    /**
     * Level-order traversal in which every second level is read backwards. Process one whole level at a time
     * from a queue, collecting its values left to right; reverse that level's list when the level number is odd
     * (the first level, number 0, goes left to right; the next goes right to left; and so on). The levels are
     * concatenated into one list. An empty tree gives an empty list.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(w) for the widest level w, plus the output
     */
    public static List<Integer> boustrophedon(Node root) {
        List<Integer> order = new ArrayList<>();
        if (root == null) {
            return order;
        }

        ArrayDeque<Node> queue = new ArrayDeque<>();
        queue.add(root);
        int level = 0;
        while (!queue.isEmpty()) {
            List<Integer> values = new ArrayList<>();
            for (int count = queue.size(); count > 0; count--) {
                Node node = queue.poll();
                values.add(node.val);
                if (node.left != null) {
                    queue.add(node.left);
                }
                if (node.right != null) {
                    queue.add(node.right);
                }
            }
            if (level % 2 == 1) {
                Collections.reverse(values);
            }
            order.addAll(values);
            level++;
        }
        return order;
    }

    private static void walk(Node node, int depth, Map<Integer, List<Integer>> levels) {
        if (node == null) {
            return;
        }
        levels.computeIfAbsent(depth, d -> new ArrayList<>()).add(node.val);
        walk(node.left, depth + 1, levels);
        walk(node.right, depth + 1, levels);
    }

    /** Independent oracle: a depth-first walk groups values by depth; odd depths are reversed. */
    public static List<Integer> boustrophedonByDepth(Node root) {
        Map<Integer, List<Integer>> levels = new TreeMap<>();
        walk(root, 0, levels);
        List<Integer> result = new ArrayList<>();
        for (Map.Entry<Integer, List<Integer>> entry : levels.entrySet()) {
            List<Integer> values = new ArrayList<>(entry.getValue());
            if (entry.getKey() % 2 == 1) {
                Collections.reverse(values);
            }
            result.addAll(values);
        }
        return result;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static int nextLabel = 0;

    private static Node randomTree(Random rng, int depth) {
        if (depth == 0 || rng.nextDouble() < 0.25) {
            return null;
        }
        int label = nextLabel++;
        Node left = randomTree(rng, depth - 1);
        Node right = randomTree(rng, depth - 1);
        return new Node(label, left, right);
    }

    public static void main(String[] args) {
        Node tree = new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3, new Node(6), new Node(7)));
        List<Integer> result = boustrophedon(tree);
        check(1, result.equals(List.of(1, 3, 2, 4, 5, 6, 7)),
                "prompt example | Expected: [1, 3, 2, 4, 5, 6, 7], Got: " + result);

        check(2, boustrophedon(null).isEmpty(), "empty tree");
        check(3, boustrophedon(new Node(9)).equals(List.of(9)), "single node");

        // Four levels: level 3 is odd, so it is reversed again.
        Node perfect = new Node(1,
                new Node(2, new Node(4, new Node(8), new Node(9)), new Node(5, new Node(10), new Node(11))),
                new Node(3, new Node(6, new Node(12), new Node(13)), new Node(7, new Node(14), new Node(15))));
        result = boustrophedon(perfect);
        List<Integer> expected = List.of(1, 3, 2, 4, 5, 6, 7, 15, 14, 13, 12, 11, 10, 9, 8);
        check(4, result.equals(expected),
                "four levels: left-to-right, right-to-left, left-to-right, right-to-left | Got: " + result);

        Node leftChain = new Node(1, new Node(2, new Node(3, new Node(4), null), null), null);
        Node rightChain = new Node(1, null, new Node(2, null, new Node(3)));
        boolean ok = boustrophedon(leftChain).equals(List.of(1, 2, 3, 4)) && boustrophedon(rightChain).equals(List.of(1, 2, 3));
        check(5, ok, "chains have one node per level, so the order is unchanged");

        Node uneven = new Node(1, new Node(2, null, new Node(5)), new Node(3, new Node(6), null));
        result = boustrophedon(uneven);
        check(6, result.equals(List.of(1, 3, 2, 5, 6)),
                "missing children are skipped, levels stay aligned | Got: " + result);

        Random rng = new Random(77);
        int bad = 0;
        for (int round = 0; round < 400; round++) {
            Node t = randomTree(rng, 6);
            if (!boustrophedon(t).equals(boustrophedonByDepth(t))) {
                bad++;
            }
        }
        check(7, bad == 0, "400 seeded random trees match the depth-grouped oracle | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
