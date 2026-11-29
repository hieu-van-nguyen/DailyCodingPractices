/*
 * This problem was asked by Dropbox.
 *
 * Given the root to a binary search tree, find the second largest node in
 * the tree.
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class SecondLargestBstNode {

    private SecondLargestBstNode() {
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
     * The largest node is found by walking right until there are no more right children. The second largest is
     * then either that node's parent (if the largest node has no left subtree, since then its parent is the next
     * value down) or the maximum of the largest node's left subtree (if it has one, since everything in that
     * subtree is smaller than the largest but the subtree's own max is the next-highest overall).
     *
     * <p>Returns null when the tree has fewer than two nodes.
     *
     * <p>Time Complexity: O(h), where h is the tree height
     * <p>Space Complexity: O(1)
     */
    public static Integer secondLargest(Node root) {
        if (root == null || (root.left == null && root.right == null)) {
            return null;  // fewer than two nodes in the tree
        }

        Node node = root;
        Node parent = null;
        while (node.right != null) {
            parent = node;
            node = node.right;
        }

        if (node.left != null) {
            node = node.left;
            while (node.right != null) {
                node = node.right;
            }
            return node.val;
        }

        return parent.val;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Node insert(Node root, int val) {
        if (root == null) {
            return new Node(val);
        }
        Node node = root;
        while (true) {
            if (val < node.val) {
                if (node.left == null) {
                    node.left = new Node(val);
                    break;
                }
                node = node.left;
            } else {
                if (node.right == null) {
                    node.right = new Node(val);
                    break;
                }
                node = node.right;
            }
        }
        return root;
    }

    public static void main(String[] args) {
        //        5
        //       / \
        //      3   8
        //     / \   \
        //    2   4   9
        Node root = new Node(5, new Node(3, new Node(2), new Node(4)), new Node(8, null, new Node(9)));

        //     5
        //      \
        //       8
        //      /
        //     6
        Node rightHeavyWithLeftChild = new Node(5, null, new Node(8, new Node(6), null));

        Node[] trees = {
            root,                                        // largest is 9, its parent is 8
            rightHeavyWithLeftChild,                     // largest is 8, its left subtree max is 6
            new Node(1, new Node(0), null),              // simple 2-node tree
            new Node(1),                                 // single node, no second largest
            null,                                        // empty tree
        };
        Integer[] expected = {8, 6, 0, null, null};

        int number = 0;
        for (int i = 0; i < trees.length; i++) {
            number++;
            Integer result = secondLargest(trees[i]);
            boolean ok = result == null ? expected[i] == null : result.equals(expected[i]);
            check(number, ok, "Expected: " + expected[i] + ", Got: " + result);
        }

        // Extra: seeded random BSTs (distinct values) against the sorted list.
        number++;
        Random rng = new Random(77);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            List<Integer> values = new ArrayList<>(new java.util.LinkedHashSet<>(randomValues(rng)));
            Node tree = null;
            for (int v : values) {
                tree = insert(tree, v);
            }
            Collections.sort(values);
            Integer want = values.size() < 2 ? null : values.get(values.size() - 2);
            Integer got = secondLargest(tree);
            if (want == null ? got != null : !want.equals(got)) {
                bad++;
            }
        }
        check(number, bad == 0, "500 seeded random BSTs match the second-largest of the sorted values | Bad: " + bad);

        // Extra: a 100000-deep right chain (iterative, no recursion).
        number++;
        Node chain = new Node(0);
        Node tail = chain;
        for (int i = 1; i < 100_000; i++) {
            tail.right = new Node(i);
            tail = tail.right;
        }
        Integer chainResult = secondLargest(chain);
        check(number, chainResult != null && chainResult == 99_998, "100000-deep right chain | Got: " + chainResult);

        if (failures > 0) {
            System.exit(1);
        }
    }

    private static List<Integer> randomValues(Random rng) {
        int n = rng.nextInt(12);
        List<Integer> values = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            values.add(rng.nextInt(40) - 20);
        }
        return values;
    }
}
