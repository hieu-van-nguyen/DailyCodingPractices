/*
 * This problem was asked by Google.
 *
 * A unival tree (which stands for "universal value") is a tree where all
 * nodes under it have the same value.
 *
 * Given the root to a binary tree, count the number of unival subtrees.
 *
 * For example, the following tree has 5 unival subtrees:
 *
 *    0
 *   / \
 *  1   0
 *     / \
 *    1   0
 *   / \
 *  1   1
 */

public final class UnivalSubtrees {

    private UnivalSubtrees() {
    }

    /** A binary tree node. */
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
     * Single post-order pass. For each node, recurse into left/right first, getting back whether each subtree is
     * unival. A node is the root of a unival subtree if both children (when present) are unival and share its
     * value. The running total is accumulated in a single-element array shared by the recursive calls.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h) recursion stack (h = tree height)
     */
    public static int countUnivalSubtrees(Node root) {
        int[] count = {0};
        isUnival(root, count);
        return count[0];
    }

    private static boolean isUnival(Node node, int[] count) {
        if (node == null) {
            return true;
        }

        boolean leftUnival = isUnival(node.left, count);
        boolean rightUnival = isUnival(node.right, count);

        if (!(leftUnival && rightUnival)) {
            return false;
        }

        if (node.left != null && node.left.val != node.val) {
            return false;
        }
        if (node.right != null && node.right.val != node.val) {
            return false;
        }

        count[0]++;
        return true;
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
        // Tree from the prompt:
        //    0
        //   / \
        //  1   0
        //     / \
        //    1   0
        //   / \
        //  1   1
        Node root = new Node(0,
                new Node(1),
                new Node(0,
                        new Node(1, new Node(1), new Node(1)),
                        new Node(0)));

        Node[] trees = {
            root,
            null,
            new Node(1),                                            // single node
            new Node(1, new Node(1), new Node(1)),                  // all same value
            new Node(1, new Node(2), new Node(1)),                  // only the two leaves
        };
        int[] expected = {5, 0, 1, 3, 2};

        for (int i = 0; i < trees.length; i++) {
            int result = countUnivalSubtrees(trees[i]);
            check(i + 1, result == expected[i], "Expected: " + expected[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
