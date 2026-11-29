/*
 * This problem was asked by Google.
 *
 * Given a binary search tree and a range [a, b] (inclusive), return the sum of
 * the elements of the binary search tree within the range.
 *
 * For example, given the following tree:
 *
 *     5
 *    / \
 *   3   8
 *  / \ / \
 * 2  4 6  10
 *
 * and the range [4, 9], return 23 (5 + 4 + 6 + 8).
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Random;

public final class BstRangeSum {

    private BstRangeSum() {
    }

    public static class TreeNode {
        private final int val;
        public TreeNode left;
        public TreeNode right;

        public TreeNode(int val) {
            this(val, null, null);
        }

        public TreeNode(int val, TreeNode left, TreeNode right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }

        /** The node's value (an accessor so a test subclass can count reads). */
        public int val() {
            return val;
        }
    }

    /**
     * Walk the tree but skip the parts that cannot contain anything in [low, high], using the BST ordering: when a
     * node is below the range (val &lt; low), its whole LEFT subtree is smaller still, so only the right child
     * matters; when it is above the range (val &gt; high), only the left child matters. A node inside the range
     * counts and both children are visited. Visits only the nodes in the range plus the nodes along the two
     * boundary paths: O(h + k) for k elements in the range.
     *
     * <p>The range is inclusive on both ends; an empty range (low &gt; high) sums to 0. An explicit stack is used so
     * a degenerate (list-shaped) tree cannot overflow the call stack. Duplicate values, if the tree has any, are
     * each counted. The sum is a long (values are ints, so it cannot overflow for fewer than 2^32 nodes).
     *
     * <p>Time Complexity: O(h + k)
     * <p>Space Complexity: O(h)
     */
    public static long rangeSum(TreeNode root, int low, int high) {
        if (low > high) {
            return 0;
        }
        long total = 0;
        Deque<TreeNode> stack = new ArrayDeque<>();
        if (root != null) {
            stack.push(root);
        }
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            int value = node.val();
            if (value < low) {
                if (node.right != null) {
                    stack.push(node.right);
                }
            } else if (value > high) {
                if (node.left != null) {
                    stack.push(node.left);
                }
            } else {
                total += value;
                if (node.left != null) {
                    stack.push(node.left);
                }
                if (node.right != null) {
                    stack.push(node.right);
                }
            }
        }
        return total;
    }

    /** Independent oracle: an in-order traversal of the whole tree, summing the values that fall in range. */
    public static long rangeSumByFlattening(TreeNode root, int low, int high) {
        List<Integer> values = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode node = root;
        while (!stack.isEmpty() || node != null) {
            while (node != null) {
                stack.push(node);
                node = node.left;
            }
            node = stack.pop();
            values.add(node.val());
            node = node.right;
        }
        long sum = 0;
        for (int v : values) {
            if (low <= v && v <= high) {
                sum += v;
            }
        }
        return sum;
    }

    /** Plain BST insertion (duplicates go right); used to build test trees. */
    public static TreeNode insert(TreeNode root, int value) {
        if (root == null) {
            return new TreeNode(value);
        }
        TreeNode node = root;
        while (true) {
            if (value < node.val()) {
                if (node.left == null) {
                    node.left = new TreeNode(value);
                    return root;
                }
                node = node.left;
            } else {
                if (node.right == null) {
                    node.right = new TreeNode(value);
                    return root;
                }
                node = node.right;
            }
        }
    }

    // --- Test Suite ---

    /** Counts how many times a node's value is read. */
    static final class CountingNode extends TreeNode {
        static int visits = 0;

        CountingNode(int val, TreeNode left, TreeNode right) {
            super(val, left, right);
        }

        @Override
        public int val() {
            visits++;
            return super.val();
        }
    }

    private static TreeNode balanced(int low, int high) {
        if (low > high) {
            return null;
        }
        int mid = (low + high) / 2;
        return new CountingNode(mid, balanced(low, mid - 1), balanced(mid + 1, high));
    }

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        TreeNode root = new TreeNode(5, new TreeNode(3, new TreeNode(2), new TreeNode(4)),
                new TreeNode(8, new TreeNode(6), new TreeNode(10)));
        long result = rangeSum(root, 4, 9);
        check(1, result == 23, "prompt example [4, 9]: 5 + 4 + 6 + 8 | Expected: 23, Got: " + result);

        int[][] ranges = {{2, 10}, {0, 100}, {6, 6}, {7, 7}, {9, 20}, {-5, 1}, {5, 5}, {2, 2}, {10, 10}, {9, 4}, {3, 8}};
        long[] expecteds = {38, 38, 6, 0, 10, 0, 5, 2, 10, 0, 26};
        int testNumber = 1;
        for (int i = 0; i < ranges.length; i++) {
            testNumber++;
            int low = ranges[i][0];
            int high = ranges[i][1];
            result = rangeSum(root, low, high);
            check(testNumber, result == expecteds[i] && expecteds[i] == rangeSumByFlattening(root, low, high),
                    "range [" + low + ", " + high + "] | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        check(testNumber, rangeSum(null, 1, 5) == 0, "empty tree");

        testNumber++;
        Random rng = new Random(150);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            TreeNode tree = null;
            int count = rng.nextInt(21);
            for (int i = 0; i < count; i++) {
                tree = insert(tree, rng.nextInt(61) - 20);       // duplicates possible
            }
            int low = rng.nextInt(71) - 25;
            int high = rng.nextInt(71) - 25;
            if (rangeSum(tree, low, high) != rangeSumByFlattening(tree, low, high)) {
                bad.add("(" + low + ", " + high + ")");
            }
        }
        check(testNumber, bad.isEmpty(),
                "500 seeded random BSTs (with duplicates) and random ranges match flatten-and-filter | Bad: "
                        + bad.subList(0, Math.min(2, bad.size())));

        testNumber++;
        TreeNode chain = new TreeNode(0);
        TreeNode node = chain;
        for (int value = 1; value < 100_000; value++) {
            node.right = new TreeNode(value);
            node = node.right;
        }
        check(testNumber, rangeSum(chain, 10, 20) == 165, "a 100000-node list-shaped tree (no recursion)");

        testNumber++;
        int n = (1 << 14) - 1;
        TreeNode tree = balanced(1, n);
        CountingNode.visits = 0;
        result = rangeSum(tree, 100, 110);
        int visits = CountingNode.visits;
        check(testNumber, result == 1155 && visits < 80, "pruning: a narrow range in a " + n
                + "-node balanced tree touches only " + visits + " value reads, not " + n);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
