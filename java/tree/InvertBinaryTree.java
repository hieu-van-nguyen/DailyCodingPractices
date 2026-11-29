/*
 * This problem was asked by Google.
 *
 * Invert a binary tree.
 *
 * For example, given the following tree:
 *
 *     a
 *    / \
 *   b   c
 *  / \  /
 * d   e f
 *
 * should become:
 *
 *   a
 *  / \
 *  c  b
 *  \  / \
 *   f e  d
 */

import java.util.ArrayList;
import java.util.List;

public final class InvertBinaryTree {

    private InvertBinaryTree() {
    }

    /** Binary tree node; the children are mutable because inversion swaps them in place. */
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
     * Recursively swap each node's left and right children, then invert both (now-swapped) subtrees. Mutates the
     * tree in place and returns the (unchanged) root for convenience; a null tree returns null.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h), recursion depth
     */
    public static <T> Node<T> invertTree(Node<T> root) {
        if (root == null) {
            return null;
        }

        Node<T> swap = root.left;
        root.left = root.right;
        root.right = swap;
        invertTree(root.left);
        invertTree(root.right);

        return root;
    }

    public static <T> List<T> toPreorder(Node<T> root) {
        List<T> values = new ArrayList<>();
        preorder(root, values);
        return values;
    }

    private static <T> void preorder(Node<T> node, List<T> out) {
        if (node == null) {
            return;
        }
        out.add(node.val);
        preorder(node.left, out);
        preorder(node.right, out);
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
        //     a            a
        //    / \          / \
        //   b   c   ->   c   b
        //  / \  /         \ / \
        // d   e f          f e d
        Node<String> d = new Node<>("d");
        Node<String> e = new Node<>("e");
        Node<String> f = new Node<>("f");
        Node<String> b = new Node<>("b", d, e);
        Node<String> c = new Node<>("c", f, null);
        Node<String> a = new Node<>("a", b, c);

        invertTree(a);
        List<String> result = toPreorder(a);
        // After inversion: a -> (c -> (None, f)) , (b -> (e, d))
        List<String> expected = List.of("a", "c", "f", "b", "e", "d");
        check(1, result.equals(expected), "Expected preorder: " + expected + ", Got: " + result);

        // Inverting twice should restore the original shape.
        invertTree(a);
        List<String> result2 = toPreorder(a);
        List<String> originalExpected = List.of("a", "b", "d", "e", "c", "f");
        check(2, result2.equals(originalExpected), "Double inversion restores original | Expected: " + originalExpected
                + ", Got: " + result2);

        // Single node and empty tree.
        Node<String> single = new Node<>("x");
        invertTree(single);
        check(3, single.left == null && single.right == null && single.val.equals("x"), "Single node unchanged");

        Node<String> result4 = invertTree(null);
        check(4, result4 == null, "Empty tree | Expected: null, Got: " + result4);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
