/*
 * This problem was asked by Google.
 *
 * Given pre-order and in-order traversals of a binary tree, write a
 * function to reconstruct the tree.
 *
 * For example, given the following preorder traversal:
 *
 * [a, b, d, e, c, f, g]
 *
 * And the following inorder traversal:
 *
 * [d, b, e, a, f, c, g]
 *
 * You should return the following tree:
 *
 *     a
 *    / \
 *   b   c
 *  / \ / \
 * d  e f  g
 */

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

public final class ReconstructTreePreorderInorder {

    private ReconstructTreePreorderInorder() {
    }

    public static final class Node<T> {
        public final T val;
        public Node<T> left;
        public Node<T> right;

        public Node(T val) {
            this(val, null, null);
        }

        public Node(T val, Node<T> left, Node<T> right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }
    }

    /**
     * The first element of {@code preorder} is always the current subtree's root. Its position in {@code inorder}
     * splits that traversal into the left subtree's in-order sequence (everything before it) and the right
     * subtree's (everything after), and their sizes tell us exactly how to split the remaining {@code preorder}
     * slice the same way. A precomputed value -> index map turns each lookup into an O(1) operation instead of a
     * linear scan.
     *
     * <p>Values must be distinct. A value of {@code preorder} missing from {@code inorder}, or a preorder that runs
     * out before the in-order ranges are exhausted, throws {@link NoSuchElementException} (Python's KeyError /
     * StopIteration). The recursion depth equals the tree height.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static <T> Node<T> buildTree(List<T> preorder, List<T> inorder) {
        Map<T, Integer> indexOf = new HashMap<>();
        for (int i = 0; i < inorder.size(); i++) {
            indexOf.put(inorder.get(i), i);
        }
        return build(preorder.iterator(), indexOf, 0, inorder.size() - 1);
    }

    private static <T> Node<T> build(Iterator<T> preIter, Map<T, Integer> indexOf, int inStart, int inEnd) {
        if (inStart > inEnd) {
            return null;
        }

        T rootVal = preIter.next();   // NoSuchElementException when preorder is exhausted
        Node<T> root = new Node<>(rootVal);

        Integer mid = indexOf.get(rootVal);
        if (mid == null) {
            throw new NoSuchElementException("value " + rootVal + " is not in the inorder traversal");
        }
        root.left = build(preIter, indexOf, inStart, mid - 1);
        root.right = build(preIter, indexOf, mid + 1, inEnd);

        return root;
    }

    public static <T> List<T> toPreorder(Node<T> root) {
        List<T> out = new ArrayList<>();
        preorder(root, out);
        return out;
    }

    private static <T> void preorder(Node<T> node, List<T> out) {
        if (node == null) {
            return;
        }
        out.add(node.val);
        preorder(node.left, out);
        preorder(node.right, out);
    }

    public static <T> List<T> toInorder(Node<T> root) {
        List<T> out = new ArrayList<>();
        inorder(root, out);
        return out;
    }

    private static <T> void inorder(Node<T> node, List<T> out) {
        if (node == null) {
            return;
        }
        inorder(node.left, out);
        out.add(node.val);
        inorder(node.right, out);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static <T> boolean roundTrips(int number, List<T> preorder, List<T> inorder) {
        Node<T> tree = buildTree(preorder, inorder);
        List<T> resultPre = toPreorder(tree);
        List<T> resultIn = toInorder(tree);
        boolean ok = resultPre.equals(preorder) && resultIn.equals(inorder);
        check(number, ok, "preorder=" + preorder + ", inorder=" + inorder + " | Rebuilt preorder=" + resultPre
                + ", inorder=" + resultIn);
        return ok;
    }

    public static void main(String[] args) throws InterruptedException {
        roundTrips(1, List.of("a", "b", "d", "e", "c", "f", "g"), List.of("d", "b", "e", "a", "f", "c", "g"));
        roundTrips(2, List.of(1), List.of(1));
        roundTrips(3, List.<Integer>of(), List.<Integer>of());
        roundTrips(4, List.of(1, 2, 3), List.of(2, 1, 3));     // balanced 3-node tree
        roundTrips(5, List.of(1, 2, 3), List.of(3, 2, 1));     // entirely left-skewed

        // Extra: the prompt tree has the expected shape.
        Node<String> tree = buildTree(List.of("a", "b", "d", "e", "c", "f", "g"), List.of("d", "b", "e", "a", "f", "c", "g"));
        check(6, tree.val.equals("a") && tree.left.val.equals("b") && tree.right.val.equals("c")
                        && tree.left.left.val.equals("d") && tree.left.right.val.equals("e")
                        && tree.right.left.val.equals("f") && tree.right.right.val.equals("g"),
                "prompt tree has the drawn shape");

        // Extra: inconsistent input is reported rather than silently accepted.
        boolean missing = false;
        try {
            buildTree(List.of(1, 2), List.of(1, 3));
        } catch (NoSuchElementException e) {
            missing = true;
        }
        boolean exhausted = false;
        try {
            buildTree(List.of(1), List.of(1, 2));
        } catch (NoSuchElementException e) {
            exhausted = true;
        }
        check(7, missing && exhausted, "value missing from inorder, or preorder too short -> NoSuchElementException");

        // Extra: a 100000-deep left-skewed tree (recursive, so run on a thread with a large stack).
        boolean[] deepOk = {false};
        Thread worker = new Thread(null, () -> {
            int n = 100_000;
            List<Integer> pre = new ArrayList<>();
            List<Integer> in = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                pre.add(n - i);
                in.add(i + 1);
            }
            Node<Integer> deep = buildTree(pre, in);
            deepOk[0] = toPreorder(deep).equals(pre) && toInorder(deep).equals(in);
        }, "deep-build", 1L << 29);
        worker.start();
        worker.join();
        check(8, deepOk[0], "100000-deep left-skewed tree rebuilds correctly");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
