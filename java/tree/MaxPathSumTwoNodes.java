/*
 * This problem was asked by Google.
 *
 * Given a binary tree of integers, find the maximum path sum between two
 * nodes. The path must go through at least one node, and does not need to
 * go through the root.
 */

public final class MaxPathSumTwoNodes {

    private MaxPathSumTwoNodes() {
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
     * Post-order: for each node, compute the best sum obtainable by continuing a path <em>downward</em> from it
     * through at most one child (needed by its parent to extend a path further up). While computing that, also
     * check the best path that bends <em>at</em> this node, using both children -- that candidate can't be extended
     * further by the parent, but it's a valid standalone path and a candidate for the global answer.
     * Negative-sum branches are clipped to 0 so a path can simply skip a child subtree that would only hurt it.
     *
     * <p>Sums are kept in longs. An empty tree has no path at all: the Python version returns -infinity, and here
     * the sentinel {@link Long#MIN_VALUE} is returned instead.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h), recursion depth
     */
    public static long maxPathSum(Node root) {
        long[] best = {Long.MIN_VALUE};
        downward(root, best);
        return best[0];
    }

    private static long downward(Node node, long[] best) {
        if (node == null) {
            return 0;
        }

        long leftGain = Math.max(downward(node.left, best), 0);
        long rightGain = Math.max(downward(node.right, best), 0);

        best[0] = Math.max(best[0], node.val + leftGain + rightGain);

        return node.val + Math.max(leftGain, rightGain);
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
        // Single node.
        long result1 = maxPathSum(new Node(5));
        check(1, result1 == 5, "Single node | Expected: 5, Got: " + result1);

        //    1
        //   / \
        //  2   3
        // Best path: 2 -> 1 -> 3 = 6 (goes through the root).
        Node throughRoot = new Node(1, new Node(2), new Node(3));
        long result2 = maxPathSum(throughRoot);
        check(2, result2 == 6, "Path through root | Expected: 6, Got: " + result2);

        //      -10
        //      /  \
        //     9    20
        //         /  \
        //        15   7
        // Best path: 15 -> 20 -> 7 = 42, doesn't touch the root at all.
        Node notThroughRoot = new Node(-10, new Node(9), new Node(20, new Node(15), new Node(7)));
        long result3 = maxPathSum(notThroughRoot);
        check(3, result3 == 42, "Best path skips the root | Expected: 42, Got: " + result3);

        // All-negative tree: the best "path" is just the single least negative node (a path must include at least
        // one node).
        Node allNegative = new Node(-3, new Node(-5), new Node(-1));
        long result4 = maxPathSum(allNegative);
        check(4, result4 == -1, "All-negative tree | Expected: -1, Got: " + result4);

        // Linear chain (no branching) -- the whole chain is the best path.
        Node chain = new Node(1, new Node(2, new Node(3), null), null);
        long result5 = maxPathSum(chain);
        check(5, result5 == 6, "Linear chain | Expected: 6, Got: " + result5);

        // Extra (Java): an empty tree has no path, so the sentinel comes back.
        check(6, maxPathSum(null) == Long.MIN_VALUE,
                "Empty tree returns the Long.MIN_VALUE sentinel (Python: -infinity)");

        // Extra (Java): sums beyond the int range do not overflow because they are kept in longs.
        Node huge = new Node(Integer.MAX_VALUE, new Node(Integer.MAX_VALUE), new Node(Integer.MAX_VALUE));
        long expected = 3L * Integer.MAX_VALUE;
        long result7 = maxPathSum(huge);
        check(7, result7 == expected, "Values near Integer.MAX_VALUE | Expected: " + expected + ", Got: " + result7);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
