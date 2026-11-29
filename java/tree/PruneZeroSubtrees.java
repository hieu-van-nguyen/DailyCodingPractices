/*
 * This question was asked by BufferBox.
 *
 * Given a binary tree where all nodes are either 0 or 1, prune the tree so
 * that subtrees containing all 0s are removed.
 *
 * For example, given the following tree:
 *
 *    0
 *   / \
 *  1   0
 *     / \
 *    1   0
 *   / \
 *  0   0
 *
 * should be pruned to:
 *
 *    0
 *   / \
 *  1   0
 *     /
 *    1
 *
 * We do not remove the tree at the root or its left child because it still
 * has a 1 as a descendant.
 */

public final class PruneZeroSubtrees {

    private PruneZeroSubtrees() {
    }

    public static final class Node {
        public int val;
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
     * Post-order: prune both children first, then a node is removable exactly when it is a 0 and nothing survived
     * beneath it. Returns the (possibly null) new root; a tree that is entirely 0s prunes to null. Mutates the tree
     * in place.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h) recursion depth
     */
    public static Node prune(Node root) {
        if (root == null) {
            return null;
        }

        root.left = prune(root.left);
        root.right = prune(root.right);

        if (root.val == 0 && root.left == null && root.right == null) {
            return null;
        }
        return root;
    }

    /** Snapshot string "(val,left,right)" with "-" for a missing child, for easy comparison (Python's nested tuple). */
    public static String toTuple(Node node) {
        if (node == null) {
            return "-";
        }
        return "(" + node.val + "," + toTuple(node.left) + "," + toTuple(node.right) + ")";
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) throws InterruptedException {
        //     0
        //    / \
        //   1   0
        //      / \
        //     1   0
        //    / \
        //   0   0
        Node tree = new Node(0, new Node(1), new Node(0, new Node(1, new Node(0), new Node(0)), new Node(0)));
        String expected = "(0,(1,-,-),(0,(1,-,-),-))";
        String result = toTuple(prune(tree));
        check(1, result.equals(expected), "prompt example | Expected: " + expected + ", Got: " + result);

        Node pruned = prune(new Node(0, new Node(0), new Node(0, new Node(0), null)));
        check(2, pruned == null, "all zeros prunes to nothing | Expected: null, Got: " + toTuple(pruned));

        result = toTuple(prune(new Node(1, new Node(1), new Node(1))));
        check(3, result.equals("(1,(1,-,-),(1,-,-))"), "all ones is untouched | Got: " + result);

        pruned = prune(null);
        check(4, pruned == null, "empty tree | Expected: null, Got: " + toTuple(pruned));

        // A 0 with a deep 1 beneath it must be kept all the way down.
        Node chain = new Node(0, new Node(0, new Node(0, new Node(1), null), null), null);
        result = toTuple(prune(chain));
        expected = "(0,(0,(0,(1,-,-),-),-),-)";
        check(5, result.equals(expected), "zeros on the path to a deep 1 are kept | Got: " + result);

        // Only the 0-leaf is removed; the root 1 stays.
        result = toTuple(prune(new Node(1, new Node(0), null)));
        check(6, result.equals("(1,-,-)"), "a 1-root loses its 0-leaf | Got: " + result);

        // A single 0 node is itself an all-zero tree.
        check(7, prune(new Node(0)) == null, "single 0 node prunes to null");

        // Extra: the algorithm is recursive, so a 100000-deep chain is run on a thread with a large stack.
        boolean[] deepOk = {false};
        Thread worker = new Thread(null, () -> {
            Node deepAllZero = null;
            Node deepWithOne = new Node(1);
            for (int i = 0; i < 100_000; i++) {
                deepAllZero = new Node(0, deepAllZero, null);
                deepWithOne = new Node(0, null, deepWithOne);
            }
            Node keptRoot = prune(deepWithOne);
            int depth = 0;
            for (Node node = keptRoot; node != null; node = node.right) {
                depth++;
            }
            deepOk[0] = prune(deepAllZero) == null && depth == 100_001;
        }, "deep-prune", 1L << 29);
        worker.start();
        worker.join();
        check(8, deepOk[0], "100000-deep chains: all zeros vanishes, the chain leading to a 1 is kept intact");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
