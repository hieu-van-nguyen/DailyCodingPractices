/*
 * This problem was asked by Google.
 *
 * Given two non-empty binary trees s and t, check whether tree t has
 * exactly the same structure and node values with a subtree of s. A
 * subtree of s is a tree consists of a node in s and all of this node's
 * descendants. The tree s could also be considered as a subtree of itself
 */

public final class SubtreeCheck {

    private SubtreeCheck() {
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

    /** True if the two trees have the same shape and values all the way down (two empty trees are the same). */
    public static boolean sameTree(Node a, Node b) {
        if (a == null || b == null) {
            return a == b;
        }
        return a.val == b.val && sameTree(a.left, b.left) && sameTree(a.right, b.right);
    }

    /**
     * For every node of s, test whether the tree rooted there is identical to t (same shape and values, all the
     * way down to the leaves -- a node with extra descendants in s does not match). s itself counts.
     *
     * <p>Time Complexity: O(n * m), where n and m are the sizes of s and t
     * <p>Space Complexity: O(h) recursion depth
     */
    public static boolean isSubtree(Node s, Node t) {
        if (s == null) {
            return false;
        }
        return sameTree(s, t) || isSubtree(s.left, t) || isSubtree(s.right, t);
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
        Node s = new Node(3, new Node(4, new Node(1), new Node(2)), new Node(5));

        String[] names = {"exact subtree", "subtree missing a child", "s is a subtree of itself", "leaf subtree",
            "absent value", "same values, different structure", "extra descendants in s", "duplicate values"};
        Node[] trees = {
            s, s, s, s, s,
            new Node(1, null, new Node(2, null, new Node(3))),
            new Node(3, new Node(4, new Node(1), new Node(2, new Node(0), null)), new Node(5)),
            new Node(1, new Node(1, new Node(1), null), null),
        };
        Node[] targets = {
            new Node(4, new Node(1), new Node(2)),
            new Node(4, new Node(1), null),
            s,
            new Node(5),
            new Node(9),
            new Node(1, null, new Node(2, new Node(3), null)),
            new Node(4, new Node(1), new Node(2)),
            new Node(1, new Node(1), null),
        };
        boolean[] expected = {true, false, true, true, false, false, false, true};

        for (int i = 0; i < names.length; i++) {
            boolean result = isSubtree(trees[i], targets[i]);
            check(i + 1, result == expected[i], names[i] + " | Expected: " + expected[i] + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
