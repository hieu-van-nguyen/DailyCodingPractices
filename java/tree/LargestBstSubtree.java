/*
 * This problem was asked by Apple.
 *
 * Given a tree, find the largest tree/subtree that is a BST.
 *
 * Given a tree, return the size of the largest tree/subtree that is a BST.
 *
 * (Using the same BST definition as p89: the left subtree's values are all
 * <= the root, and the right subtree's values are all >= the root.)
 */

public final class LargestBstSubtree {

    private LargestBstSubtree() {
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

    /** Per-subtree summary: validity, size and value range (min/max are +/- infinity for an empty subtree). */
    private record Info(boolean isBst, int size, long min, long max) {
    }

    /**
     * Post-order: for each node, first learn whether its left and right subtrees are themselves valid BSTs (and
     * their size/min/max), then decide whether the current node extends that into a larger valid BST or whether
     * the subtree is broken. Each subtree reports (isBst, size, min, max) so each parent can check the
     * {@code <=}/{@code >=} constraint against its children's min/max without re-walking the subtree. An empty
     * subtree reports (true, 0, +infinity, -infinity), played here by Long.MAX_VALUE / Long.MIN_VALUE (every
     * int value lies strictly between them).
     *
     * <p>Whenever a subtree turns out not to be a BST, its reported size is irrelevant to the parent (the parent
     * can never be a BST either), but the running best size found so far has already recorded it.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h), recursion depth
     */
    public static int largestBstSubtree(Node root) {
        int[] best = {0};
        helper(root, best);
        return best[0];
    }

    private static Info helper(Node node, int[] best) {
        if (node == null) {
            return new Info(true, 0, Long.MAX_VALUE, Long.MIN_VALUE);
        }

        Info left = helper(node.left, best);
        Info right = helper(node.right, best);

        if (left.isBst() && right.isBst() && left.max() <= node.val && node.val <= right.min()) {
            int size = left.size() + right.size() + 1;
            best[0] = Math.max(best[0], size);
            return new Info(true, size, Math.min(left.min(), node.val), Math.max(right.max(), node.val));
        }

        return new Info(false, 0, Long.MIN_VALUE, Long.MAX_VALUE);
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
        // Entire tree is a valid BST -> answer is the whole tree's size.
        Node wholeBst = new Node(5, new Node(3), new Node(8));
        int result1 = largestBstSubtree(wholeBst);
        check(1, result1 == 3, "Entire tree is a BST | Expected: 3, Got: " + result1);

        //        10
        //       /  \
        //      5    15
        //     / \     \
        //    1   8     7   <- 7 breaks the BST property at the root (7 < 10
        //                     but sits in the right subtree), and also at 15
        //                     (7 < 15, fine) -- but the left subtree {5,1,8}
        //                     is itself a valid 3-node BST.
        Node leftSubtreeBst = new Node(10,
                new Node(5, new Node(1), new Node(8)),
                new Node(15, null, new Node(7)));
        int result2 = largestBstSubtree(leftSubtreeBst);
        check(2, result2 == 3, "Largest valid BST is the left subtree | Expected: 3, Got: " + result2);

        // Single node.
        int result3 = largestBstSubtree(new Node(42));
        check(3, result3 == 1, "Single node | Expected: 1, Got: " + result3);

        // Empty tree.
        int result4 = largestBstSubtree(null);
        check(4, result4 == 0, "Empty tree | Expected: 0, Got: " + result4);

        // Equal values allowed (per the <=/>= rule) without breaking the BST.
        Node equalValues = new Node(5, new Node(5), new Node(5));
        int result5 = largestBstSubtree(equalValues);
        check(5, result5 == 3, "Equal values form a valid BST | Expected: 3, Got: " + result5);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
