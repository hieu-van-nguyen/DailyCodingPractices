/*
 * This problem was asked by Amazon.
 *
 * Given a node in a binary search tree, return the next bigger element,
 * also known as the inorder successor.
 *
 * For example, the inorder successor of 22 is 30.
 *
 *    10
 *   /  \
 *  5    30
 *      /  \
 *    22    35
 *
 * You can assume each node has a parent pointer.
 */

public final class InorderSuccessor {

    private InorderSuccessor() {
    }

    /** BST node with a parent pointer; the constructor sets the parent of each child it is given. */
    public static final class Node {
        public final int val;
        public final Node left;
        public final Node right;
        public Node parent;

        public Node(int val) {
            this(val, null, null);
        }

        public Node(int val, Node left, Node right) {
            this.val = val;
            this.left = left;
            this.right = right;
            this.parent = null;
            if (left != null) {
                left.parent = this;
            }
            if (right != null) {
                right.parent = this;
            }
        }
    }

    /**
     * Two cases, no traversal of the whole tree needed:
     * <ol>
     * <li>The node has a right subtree: the successor is that subtree's leftmost node (the smallest value larger
     * than the node).</li>
     * <li>Otherwise climb parent pointers until we move up from a <em>left</em> child; that parent is the first
     * ancestor larger than the node. If we run out of ancestors, the node is the maximum and has no successor
     * (null).</li>
     * </ol>
     * A null node throws {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(h)
     * <p>Space Complexity: O(1)
     */
    public static Node inorderSuccessor(Node node) {
        if (node == null) {
            throw new IllegalArgumentException("node must not be null");
        }
        if (node.right != null) {
            Node current = node.right;
            while (current.left != null) {
                current = current.left;
            }
            return current;
        }

        Node child = node;
        Node parent = node.parent;
        while (parent != null && parent.right == child) {
            child = parent;
            parent = parent.parent;
        }
        return parent;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String show(Node node) {
        return node == null ? "null" : String.valueOf(node.val);
    }

    public static void main(String[] args) {
        //    10
        //   /  \
        //  5    30
        //      /  \
        //    22    35
        Node n22 = new Node(22);
        Node n35 = new Node(35);
        Node n30 = new Node(30, n22, n35);
        Node n5 = new Node(5);
        Node n10 = new Node(10, n5, n30);

        Node[] nodes = {n22, n5, n10, n30, n35};
        Node[] expecteds = {
            n30,      // prompt example: no right child, parent is the successor
            n10,      // left child -> its parent
            n22,      // right subtree's leftmost node
            n35,      // right subtree with no left spine
            null,     // maximum has no successor
        };
        int number = 0;
        for (int i = 0; i < nodes.length; i++) {
            number++;
            Node result = inorderSuccessor(nodes[i]);
            check(number, result == expecteds[i], "successor of " + nodes[i].val + " | Expected: " + show(expecteds[i])
                    + ", Got: " + show(result));
        }

        // Climb more than one level: 6 is a right child of 4, which is the
        // left child of 8, so the successor of 6 is 8.
        //      8
        //     /
        //    4
        //     \
        //      6
        Node n6 = new Node(6);
        Node n4 = new Node(4, null, n6);
        Node n8 = new Node(8, n4, null);
        Node result = inorderSuccessor(n6);
        check(6, result == n8, "climbs past a right-child link to the grandparent | Expected: 8, Got: " + show(result));

        // Every node's successor must match the sorted order of the whole tree.
        Node[] sorted = {n5, n10, n22, n30, n35};
        boolean ok = true;
        for (int i = 0; i < sorted.length - 1; i++) {
            ok &= inorderSuccessor(sorted[i]) == sorted[i + 1];
        }
        check(7, ok, "chaining successors visits 5, 10, 22, 30, 35 in order");

        boolean rejected = false;
        try {
            inorderSuccessor(null);
        } catch (IllegalArgumentException e) {
            rejected = true;
        }
        check(8, rejected, "a null node throws IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
