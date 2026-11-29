/*
 * This problem was asked by Google.
 *
 * Given the root of a binary tree, return a deepest node. For example, in
 * the following tree, return d.
 *
 *     a
 *    / \
 *   b   c
 *  /
 * d
 */

import java.util.ArrayList;
import java.util.List;

public final class DeepestNode {

    private DeepestNode() {
    }

    public static final class Node<T> {
        public final T val;
        public Node<T> left;
        public Node<T> right;

        public Node(T val) {
            this(val, null, null);
        }

        public Node(T val, Node<T> left, Node<T> right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }
    }

    /**
     * Level-order (BFS) traversal: the last node dequeued is guaranteed to be on the deepest level, since every
     * shallower level is fully drained from the queue before any deeper node is added. Returns null for an empty
     * tree.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) for the queue (worst case, a full last level)
     */
    public static <T> Node<T> deepestNode(Node<T> root) {
        if (root == null) {
            return null;
        }

        List<Node<T>> queue = new ArrayList<>();
        queue.add(root);
        Node<T> last = root;

        while (!queue.isEmpty()) {
            List<Node<T>> nextQueue = new ArrayList<>();
            for (Node<T> node : queue) {
                last = node;
                if (node.left != null) {
                    nextQueue.add(node.left);
                }
                if (node.right != null) {
                    nextQueue.add(node.right);
                }
            }
            queue = nextQueue;
        }

        return last;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        //     a
        //    / \
        //   b   c
        //  /
        // d
        Node<String> d = new Node<>("d");
        Node<String> b = new Node<>("b", d, null);
        Node<String> c = new Node<>("c");
        Node<String> a = new Node<>("a", b, c);

        Node<String> result1 = deepestNode(a);
        check(1, result1 == d, "Unique deepest node | Expected: d, Got: " + (result1 != null ? result1.val : null));

        // Two nodes tied for deepest -- assert membership, not one hardcoded node.
        Node<String> e = new Node<>("e");
        Node<String> f = new Node<>("f");
        Node<String> b2 = new Node<>("b", e, null);
        Node<String> c2 = new Node<>("c", null, f);
        Node<String> a2 = new Node<>("a", b2, c2);
        Node<String> result2 = deepestNode(a2);
        check(2, result2 == e || result2 == f,
                "Two-deepest tie | Expected: e or f, Got: " + (result2 != null ? result2.val : null));

        // Single node tree.
        Node<String> single = new Node<>("x");
        Node<String> result3 = deepestNode(single);
        check(3, result3 == single, "Single-node tree | Expected: x, Got: " + (result3 != null ? result3.val : null));

        // Empty tree.
        Node<String> result4 = deepestNode(null);
        check(4, result4 == null, "Empty tree | Expected: None, Got: " + result4);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
