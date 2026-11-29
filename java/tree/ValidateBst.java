/*
 * This problem was asked by LinkedIn.
 *
 * Determine whether a tree is a valid binary search tree.
 *
 * A binary search tree is a tree with two children, left and right, and
 * satisfies the constraint that the key in the left child must be less
 * than or equal to the root and the key in the right child must be
 * greater than or equal to the root.
 */

public final class ValidateBst {

    private ValidateBst() {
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
     * Carry a (lower, upper) bound down from the root, not just a check against the immediate parent -- a node
     * must respect every ancestor's constraint, not only its direct parent's. Each step down narrows the bound:
     * going left tightens the upper bound to the current value, going right tightens the lower bound. The bounds
     * start at Long.MIN_VALUE / Long.MAX_VALUE (Python used -inf / inf), which every int value satisfies.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h), recursion depth
     */
    public static boolean isValidBst(Node root) {
        return isValidBst(root, Long.MIN_VALUE, Long.MAX_VALUE);
    }

    public static boolean isValidBst(Node root, long lower, long upper) {
        if (root == null) {
            return true;
        }

        if (!(lower <= root.val && root.val <= upper)) {
            return false;
        }

        return isValidBst(root.left, lower, root.val) && isValidBst(root.right, root.val, upper);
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
        //   5
        //  / \
        // 3   8
        Node valid = new Node(5, new Node(3), new Node(8));
        boolean result1 = isValidBst(valid);
        check(1, result1, "Valid small BST | Expected: true, Got: " + result1);

        //   5
        //  / \
        // 8   3   <- direct children swapped relative to the root
        Node invalidDirect = new Node(5, new Node(8), new Node(3));
        boolean result2 = isValidBst(invalidDirect);
        check(2, !result2, "Direct child violation | Expected: false, Got: " + result2);

        // Ancestor-bound violation that a parent-only check would miss:
        //      10
        //     /
        //    5
        //     \
        //      15     <- 15 > 5 passes a check against its immediate parent,
        //                but 15 sits in 10's LEFT subtree, where every value
        //                must be <= 10. A BST checker that only compares each
        //                node to its direct parent would wrongly call this
        //                valid.
        Node grandparentViolation = new Node(10, new Node(5, null, new Node(15)), null);
        boolean result3 = isValidBst(grandparentViolation);
        check(3, !result3, "15 violates ancestor 10 despite passing parent 5 | Expected: false, Got: " + result3);

        // Equal values allowed on both sides, per this prompt's <= / >= rule.
        Node equalValues = new Node(5, new Node(5), new Node(5));
        boolean result4 = isValidBst(equalValues);
        check(4, result4, "Equal values allowed | Expected: true, Got: " + result4);

        // Single node and empty tree.
        check(5, isValidBst(new Node(1)), "Single node | Expected: true");
        check(6, isValidBst(null), "Empty tree | Expected: true");

        Node extremes = new Node(0, new Node(Integer.MIN_VALUE), new Node(Integer.MAX_VALUE));
        Node extremesBad = new Node(Integer.MIN_VALUE, null, new Node(Integer.MIN_VALUE, new Node(0), null));
        check(7, isValidBst(extremes) && !isValidBst(extremesBad),
                "extreme int values stay within the initial bounds | Expected: true then false");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
