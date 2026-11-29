/*
 * This problem was asked by PayPal.
 *
 * Given a binary tree, determine whether or not it is height-balanced. A
 * height-balanced binary tree can be defined as one in which the heights of
 * the two subtrees of any node never differ by more than one.
 */

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class IsHeightBalanced {

    private IsHeightBalanced() {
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

    private record Frame(Node node, boolean childrenDone) {
    }

    /**
     * One post-order pass that computes every node's height from its children's heights and checks the balance
     * rule on the way, instead of recomputing heights at every node (which would cost O(n^2) on a long chain).
     * The first node whose subtrees differ in height by more than one ends the search with false. The traversal
     * uses an explicit stack, so a very deep tree cannot overflow the call stack. An empty tree (null) has
     * height 0 and is balanced.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static boolean isBalanced(Node root) {
        Map<Node, Integer> heights = new IdentityHashMap<>();   // node -> height, filled children-first
        Deque<Frame> stack = new ArrayDeque<>();
        stack.push(new Frame(root, false));
        while (!stack.isEmpty()) {
            Frame frame = stack.pop();
            Node node = frame.node();
            if (node == null) {
                continue;
            }
            if (!frame.childrenDone()) {
                stack.push(new Frame(node, true));
                stack.push(new Frame(node.right, false));
                stack.push(new Frame(node.left, false));
            } else {
                int left = heightOf(heights, node.left);
                int right = heightOf(heights, node.right);
                if (Math.abs(left - right) > 1) {
                    return false;
                }
                heights.put(node, 1 + Math.max(left, right));
            }
        }
        return true;
    }

    private static int heightOf(Map<Node, Integer> heights, Node child) {
        return child != null ? heights.get(child) : 0;
    }

    /** Independent oracle: the textbook recursion that recomputes heights at every node. */
    public static boolean isBalancedNaive(Node node) {
        if (node == null) {
            return true;
        }
        return Math.abs(height(node.left) - height(node.right)) <= 1
                && isBalancedNaive(node.left) && isBalancedNaive(node.right);
    }

    private static int height(Node n) {
        return n == null ? 0 : 1 + Math.max(height(n.left), height(n.right));
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Node randomTree(Random rng, int depth) {
        if (depth == 0 || rng.nextDouble() < 0.2) {
            return null;
        }
        Node left = randomTree(rng, depth - 1);
        Node right = randomTree(rng, depth - 1);
        return new Node(0, left, right);
    }

    public static void main(String[] args) {
        check(1, isBalanced(null), "empty tree | Expected: true");
        check(2, isBalanced(new Node(1)), "single node | Expected: true");
        check(3, isBalanced(new Node(1, new Node(2), null)), "a child on one side only: heights 1 and 0 | Expected: true");
        check(4, !isBalanced(new Node(1, new Node(2, new Node(3), null), null)),
                "a chain of three: heights 2 and 0 | Expected: false");
        check(5, isBalanced(new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3, new Node(6), new Node(7)))),
                "perfect tree | Expected: true");

        // The root's two subtrees both have height 3, but the left one is itself unbalanced:
        // node 2 has a chain of height 2 on the left and nothing on the right.
        Node unbalancedInside = new Node(1, new Node(2, new Node(4, new Node(8), null), null),
                new Node(3, new Node(5, new Node(9), null), new Node(6)));
        check(6, !isBalanced(unbalancedInside), "balanced at the root but not deeper down | Expected: false");

        Node chain = null;
        for (int i = 0; i < 5000; i++) {
            chain = new Node(i, chain, null);
        }
        check(7, !isBalanced(chain), "a 5000-deep chain is handled without recursion | Expected: false");

        Random rng = new Random(66);
        int bad = 0;
        Set<Boolean> outcomes = new HashSet<>();
        for (int round = 0; round < 400; round++) {
            Node tree = randomTree(rng, 5);
            boolean result = isBalanced(tree);
            outcomes.add(result);
            if (result != isBalancedNaive(tree)) {
                bad++;
            }
        }
        check(8, bad == 0 && outcomes.size() == 2,
                "400 seeded random trees match the naive recursion (both outcomes occur) | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
