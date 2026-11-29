/*
 * This problem was asked by Amazon.
 *
 * Given a complete binary tree, count the number of nodes in faster than
 * O(n) time. Recall that a complete binary tree has every level filled
 * except the last, and the nodes in the last level are filled starting from
 * the left.
 */

import java.util.function.IntFunction;

public final class CountCompleteTreeNodes {

    private CountCompleteTreeNodes() {
    }

    public static class Node {
        public final Integer val;
        protected Node left;
        protected Node right;

        public Node() {
            this(null, null, null);
        }

        public Node(Integer val) {
            this(val, null, null);
        }

        public Node(Integer val, Node left, Node right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }

        /** The left child (an accessor so a test subclass can count child reads). */
        public Node left() {
            return left;
        }

        public Node right() {
            return right;
        }

        public void setLeft(Node value) {
            this.left = value;
        }

        public void setRight(Node value) {
            this.right = value;
        }
    }

    /**
     * Compare the heights of the leftmost path and the rightmost path. If they are equal, the tree is perfect,
     * with 2^h - 1 nodes and nothing more to look at. Otherwise count the root plus both subtrees recursively. In
     * a complete tree at most one subtree of any node is not perfect, so only one branch keeps recursing: one
     * O(log n) height walk per level of an O(log n) descent.
     *
     * <p>Time Complexity: O(log^2 n)
     * <p>Space Complexity: O(log n) for the recursion
     */
    public static long countNodes(Node root) {
        if (root == null) {
            return 0;
        }

        int leftHeight = 0;
        Node node = root;
        while (node != null) {
            leftHeight++;
            node = node.left();
        }
        int rightHeight = 0;
        node = root;
        while (node != null) {
            rightHeight++;
            node = node.right();
        }

        if (leftHeight == rightHeight) {
            return (1L << leftHeight) - 1;
        }
        return 1 + countNodes(root.left()) + countNodes(root.right());
    }

    /** A complete tree with n nodes: node i has children 2i and 2i + 1 (heap numbering). */
    public static Node buildCompleteTree(int n) {
        return buildCompleteTree(n, Node::new);
    }

    public static Node buildCompleteTree(int n, IntFunction<Node> nodeFactory) {
        Node[] nodes = new Node[n + 1];
        for (int i = 1; i <= n; i++) {
            nodes[i] = nodeFactory.apply(i);
        }
        for (int i = 1; i <= n; i++) {
            if (2 * i <= n) {
                nodes[i].setLeft(nodes[2 * i]);
            }
            if (2 * i + 1 <= n) {
                nodes[i].setRight(nodes[2 * i + 1]);
            }
        }
        return n > 0 ? nodes[1] : null;
    }

    // --- Test Suite ---

    /** Counts how many times a child pointer is read. */
    static final class CountingNode extends Node {
        static int reads = 0;

        CountingNode(int val) {
            super(val);
        }

        @Override
        public Node left() {
            reads++;
            return super.left();
        }

        @Override
        public Node right() {
            reads++;
            return super.right();
        }
    }

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        check(1, countNodes(null) == 0, "empty tree | Expected: 0");
        check(2, countNodes(new Node(1)) == 1, "single node | Expected: 1");

        // Hand-built: root with two children and one grandchild on the left.
        Node tree = new Node(1, new Node(2, new Node(4), null), new Node(3));
        long result = countNodes(tree);
        check(3, result == 4, "last level only partly filled | Expected: 4, Got: " + result);

        StringBuilder bad = new StringBuilder();
        int badCount = 0;
        for (int n = 0; n < 300; n++) {
            if (countNodes(buildCompleteTree(n)) != n) {
                if (badCount < 5) {
                    bad.append(bad.length() > 0 ? ", " : "").append(n);
                }
                badCount++;
            }
        }
        check(4, badCount == 0, "complete trees of every size from 0 to 299 | Bad: [" + bad + "]");

        // Prove sub-linear work: count how many times child pointers are read.
        int n = 100000;
        Node big = buildCompleteTree(n, CountingNode::new);
        CountingNode.reads = 0;
        result = countNodes(big);
        int reads = CountingNode.reads;
        boolean ok = result == n && reads < 2000;
        check(5, ok, n + " nodes counted with far fewer than n child reads | Got: " + result + ", reads: " + reads);

        Node perfect = buildCompleteTree(1023);
        check(6, countNodes(perfect) == 1023, "perfect tree is answered from its height | Expected: 1023");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
