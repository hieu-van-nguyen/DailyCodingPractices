/*
 * This problem was asked by Yahoo.
 *
 * Recall that a full binary tree is one in which each node is either a leaf
 * node, or has two children. Given a binary tree, convert it to a full one
 * by removing nodes with only one child.
 *
 * For example, given the following tree:
 *
 *          0
 *       /     \
 *     1         2
 *   /            \
 * 3                 4
 *   \             /   \
 *     5          6     7
 *
 * You should convert it to:
 *
 *      0
 *   /     \
 * 5         4
 *         /   \
 *        6     7
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class ConvertToFullBinaryTree {

    private ConvertToFullBinaryTree() {
    }

    public static final class Node {
        public final int val;
        public Node left;
        public Node right;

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
     * Post-order. A node with two children stays, with both subtrees converted. A node with exactly one child is
     * removed: it is replaced by its converted child subtree (which may itself have been replaced). A leaf stays as
     * it is. The tree is edited in place by re-linking, and the root of the converted tree is returned, which is a
     * different node when the original root had a single child (a chain of single children collapses to the leaf
     * at its end). An empty tree stays empty.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h) for the recursion
     */
    public static Node makeFull(Node root) {
        if (root == null) {
            return null;
        }
        if (root.left != null && root.right != null) {
            root.left = makeFull(root.left);
            root.right = makeFull(root.right);
            return root;
        }
        if (root.left != null) {
            return makeFull(root.left);
        }
        if (root.right != null) {
            return makeFull(root.right);
        }
        return root;
    }

    public static boolean isFull(Node root) {
        if (root == null) {
            return true;
        }
        if ((root.left == null) != (root.right == null)) {
            return false;
        }
        return isFull(root.left) && isFull(root.right);
    }

    public static String toTuple(Node node) {
        return node == null ? "None" : "(" + node.val + ", " + toTuple(node.left) + ", " + toTuple(node.right) + ")";
    }

    /** Independent oracle input: values of nodes with 0 or 2 children, in preorder, from the ORIGINAL tree. */
    public static List<Integer> preorderOfKeptNodes(Node node) {
        List<Integer> result = new ArrayList<>();
        collectKept(node, result);
        return result;
    }

    private static void collectKept(Node node, List<Integer> out) {
        if (node == null) {
            return;
        }
        if ((node.left == null) == (node.right == null)) {
            out.add(node.val);
        }
        collectKept(node.left, out);
        collectKept(node.right, out);
    }

    public static List<Integer> preorder(Node node) {
        List<Integer> result = new ArrayList<>();
        collectPreorder(node, result);
        return result;
    }

    private static void collectPreorder(Node node, List<Integer> out) {
        if (node == null) {
            return;
        }
        out.add(node.val);
        collectPreorder(node.left, out);
        collectPreorder(node.right, out);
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
        Node tree = new Node(0, new Node(1, new Node(3, null, new Node(5)), null),
                new Node(2, null, new Node(4, new Node(6), new Node(7))));
        String result = toTuple(makeFull(tree));
        String expected = "(0, (5, None, None), (4, (6, None, None), (7, None, None)))";
        check(1, result.equals(expected), "prompt example | Expected: " + expected + ", Got: " + result);

        check(2, makeFull(null) == null, "empty tree");
        check(3, toTuple(makeFull(new Node(1))).equals("(1, None, None)"), "single node stays");

        result = toTuple(makeFull(new Node(1, new Node(2, null, new Node(3)), null)));
        check(4, result.equals("(3, None, None)"),
                "a chain of single children collapses to its leaf, so the root changes | Got: " + result);

        Node full = new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3));
        String snapshot = toTuple(full);
        check(5, toTuple(makeFull(full)).equals(snapshot), "a tree that is already full is unchanged");

        // A one-child node in the middle of a deeper tree: 1 -> (2 -> 3 only-right) and 4.
        tree = new Node(1, new Node(2, null, new Node(3, new Node(5), new Node(6))), new Node(4));
        result = toTuple(makeFull(tree));
        expected = "(1, (3, (5, None, None), (6, None, None)), (4, None, None))";
        check(6, result.equals(expected), "a single-child node deep inside is spliced out | Got: " + result);

        Random rng = new Random(73);
        int bad = 0;
        for (int round = 0; round < 400; round++) {
            Node original = randomTree(rng, 6);
            List<Integer> expectedValues = preorderOfKeptNodes(original);
            Node converted = makeFull(original);
            if (!isFull(converted) || !preorder(converted).equals(expectedValues)) {
                bad++;
            }
        }
        check(7, bad == 0, "400 seeded random trees: the result is full and holds exactly the 0- and 2-child nodes "
                + "in their original preorder | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
