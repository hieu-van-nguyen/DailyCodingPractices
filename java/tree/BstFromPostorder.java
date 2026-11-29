/*
 * This problem was asked by Google.
 *
 * Given the sequence of keys visited by a postorder traversal of a binary
 * search tree, reconstruct the tree.
 *
 * For example, given the sequence 2, 4, 3, 8, 7, 5, you should construct
 * the following tree:
 *
 *     5
 *    / \
 *   3   7
 *  / \   \
 * 2   4   8
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class BstFromPostorder {

    private BstFromPostorder() {
    }

    public static final class Node {
        public final int val;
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
     * Postorder is left, right, root, so the LAST key is the root. Read the sequence backwards (root, then right
     * subtree, then left subtree) and keep an open interval (low, high) that the next key must fall in: a key
     * outside it belongs to some ancestor's other side, so the current subtree ends there. Going right first is
     * essential, because reversed postorder visits the right subtree before the left one.
     *
     * <p>Keys are assumed distinct. If the sequence is not the postorder of any BST (a key out of range is left
     * over, or a key repeats), {@link IllegalArgumentException} is thrown. An empty sequence returns null.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h) recursion, h up to n for a skewed tree
     */
    public static Node buildBstFromPostorder(int[] postorder) {
        int[] index = {postorder.length - 1};
        Node root = build(postorder, index, Long.MIN_VALUE, Long.MAX_VALUE);
        if (index[0] != -1) {
            throw new IllegalArgumentException("sequence is not the postorder traversal of a BST");
        }
        return root;
    }

    // low and high are exclusive bounds; Long.MIN_VALUE / Long.MAX_VALUE stand in for -infinity / +infinity.
    private static Node build(int[] postorder, int[] index, long low, long high) {
        if (index[0] < 0 || !(low < postorder[index[0]] && postorder[index[0]] < high)) {
            return null;
        }
        Node node = new Node(postorder[index[0]]);
        index[0]--;
        node.right = build(postorder, index, node.val, high);
        node.left = build(postorder, index, low, node.val);
        return node;
    }

    public static List<Integer> postorderOf(Node node) {
        List<Integer> result = new ArrayList<>();
        collectPostorder(node, result);
        return result;
    }

    private static void collectPostorder(Node node, List<Integer> out) {
        if (node == null) {
            return;
        }
        collectPostorder(node.left, out);
        collectPostorder(node.right, out);
        out.add(node.val);
    }

    /** Structure as (val, left, right) tuples, None for an empty child (rendered as a string). */
    public static String toTuple(Node node) {
        if (node == null) {
            return "None";
        }
        return "(" + node.val + ", " + toTuple(node.left) + ", " + toTuple(node.right) + ")";
    }

    public static Node insert(Node root, int val) {
        if (root == null) {
            return new Node(val);
        }
        if (val < root.val) {
            root.left = insert(root.left, val);
        } else {
            root.right = insert(root.right, val);
        }
        return root;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean throwsIllegalArgument(int[] bad) {
        try {
            buildBstFromPostorder(bad);
            return false;
        } catch (IllegalArgumentException e) {
            return true;
        }
    }

    public static void main(String[] args) {
        String result = toTuple(buildBstFromPostorder(new int[]{2, 4, 3, 8, 7, 5}));
        String expected = "(5, (3, (2, None, None), (4, None, None)), (7, None, (8, None, None)))";
        check(1, result.equals(expected), "prompt example | Expected: " + expected + ", Got: " + result);

        check(2, buildBstFromPostorder(new int[]{}) == null, "empty sequence -> None");

        result = toTuple(buildBstFromPostorder(new int[]{7}));
        check(3, result.equals("(7, None, None)"), "single key | Got: " + result);

        result = toTuple(buildBstFromPostorder(new int[]{1, 2, 3}));
        expected = "(3, (2, (1, None, None), None), None)";
        check(4, result.equals(expected), "left-skewed chain | Got: " + result);

        result = toTuple(buildBstFromPostorder(new int[]{3, 2, 1}));
        expected = "(1, None, (2, None, (3, None, None)))";
        check(5, result.equals(expected), "right-skewed chain | Got: " + result);

        // Round trip against independently built trees: insert a random permutation, take its postorder, rebuild,
        // and compare structure.
        java.util.Random rng = new java.util.Random(11);
        List<String> mismatches = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            List<Integer> pool = new ArrayList<>();
            for (int i = 0; i < 100; i++) {
                pool.add(i);
            }
            java.util.Collections.shuffle(pool, rng);
            int count = 1 + rng.nextInt(12);
            List<Integer> keys = pool.subList(0, count);
            Node original = null;
            for (int key : keys) {
                original = insert(original, key);
            }
            int[] post = postorderOf(original).stream().mapToInt(Integer::intValue).toArray();
            Node rebuilt = buildBstFromPostorder(post);
            if (!toTuple(rebuilt).equals(toTuple(original))) {
                mismatches.add(keys.toString());
            }
        }
        check(6, mismatches.isEmpty(), "300 seeded random BSTs round-trip with identical structure | Mismatches: "
                + mismatches.subList(0, Math.min(2, mismatches.size())));

        int[][] bads = {{3, 1, 2}, {1, 1}};
        String[] names = {"not a BST postorder", "duplicate key"};
        for (int i = 0; i < bads.length; i++) {
            check(7 + i, throwsIllegalArgument(bads[i]),
                    names[i] + " " + Arrays.toString(bads[i]) + " raises IllegalArgumentException");
        }

        int[] sequence = {2, 4, 3, 8, 7, 5};
        boolean ok = postorderOf(buildBstFromPostorder(sequence)).equals(Arrays.asList(2, 4, 3, 8, 7, 5));
        check(9, ok, "the rebuilt tree's postorder is the input");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
