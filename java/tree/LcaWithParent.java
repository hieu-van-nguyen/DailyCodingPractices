/*
 * This problem was asked by Twitter.
 *
 * Given a binary tree, find the lowest common ancestor (LCA) of two given
 * nodes in the tree. Assume that each node in the tree also has a pointer
 * to its parent.
 *
 * According to the definition of LCA on Wikipedia: "The lowest common
 * ancestor is defined between two nodes v and w as the lowest node in T
 * that has both v and w as descendants (where we allow a node to be a
 * descendant of itself)."
 */

public final class LcaWithParent {

    private LcaWithParent() {
    }

    /** Binary tree node with a parent pointer; the constructor wires the children's parent pointers. */
    public static final class Node<T> {
        public final T val;
        public final Node<T> left;
        public final Node<T> right;
        public Node<T> parent;

        public Node(T val) {
            this(val, null, null);
        }

        public Node(T val, Node<T> left, Node<T> right) {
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

    private static <T> int depth(Node<T> node) {
        int depth = 0;
        while (node.parent != null) {
            node = node.parent;
            depth++;
        }
        return depth;
    }

    /**
     * The parent pointers make a subtree search unnecessary. Measure each node's depth, lift the deeper node
     * until both are at the same depth, then climb both one step at a time until they meet. That meeting node is
     * the lowest node that is an ancestor of (or equal to) both. If the nodes belong to different trees the climbs
     * run off the top together and null is returned.
     *
     * <p>Time Complexity: O(h)
     * <p>Space Complexity: O(1)
     */
    public static <T> Node<T> lowestCommonAncestor(Node<T> a, Node<T> b) {
        int depthA = depth(a);
        int depthB = depth(b);
        while (depthA > depthB) {
            a = a.parent;
            depthA--;
        }
        while (depthB > depthA) {
            b = b.parent;
            depthB--;
        }

        while (a != b) {
            a = a.parent;
            b = b.parent;
            if (a == null || b == null) {
                return null;
            }
        }
        return a;
    }

    // --- Test Suite ---

    private static int failures = 0;
    private static int testNumber = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static void checkLca(Node<Integer> a, Node<Integer> b, Node<Integer> expected) {
        testNumber++;
        Node<Integer> result = lowestCommonAncestor(a, b);
        Integer got = result != null ? result.val : null;
        check(testNumber, result == expected, "LCA(" + a.val + ", " + b.val + ") | Expected: " + expected.val
                + ", Got: " + got);
    }

    public static void main(String[] args) {
        //         3
        //       /   \
        //      5     1
        //     / \   / \
        //    6   2 0   8
        //       / \
        //      7   4
        Node<Integer> n7 = new Node<>(7);
        Node<Integer> n4 = new Node<>(4);
        Node<Integer> n6 = new Node<>(6);
        Node<Integer> n2 = new Node<>(2, n7, n4);
        Node<Integer> n5 = new Node<>(5, n6, n2);
        Node<Integer> n0 = new Node<>(0);
        Node<Integer> n8 = new Node<>(8);
        Node<Integer> n1 = new Node<>(1, n0, n8);
        Node<Integer> n3 = new Node<>(3, n5, n1);

        checkLca(n5, n1, n3);    // different subtrees -> root
        checkLca(n5, n4, n5);    // one node is the ancestor of the other
        checkLca(n6, n4, n5);
        checkLca(n7, n4, n2);    // siblings -> their parent
        checkLca(n6, n6, n6);    // a node is its own descendant
        checkLca(n0, n8, n1);
        checkLca(n7, n8, n3);

        testNumber++;
        Node<Integer> otherTreeNode = new Node<>(100);
        Node<Integer> result = lowestCommonAncestor(n6, otherTreeNode);
        check(testNumber, result == null, "Nodes in different trees | Expected: null, Got: "
                + (result == null ? null : result.val));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
