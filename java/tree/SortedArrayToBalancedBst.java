/*
 * This problem was asked by Etsy.
 *
 * Given a sorted array, convert it into a height-balanced binary search tree.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class SortedArrayToBalancedBst {

    private SortedArrayToBalancedBst() {
    }

    /** A binary tree node. */
    public static final class TreeNode {
        public final int val;
        public final TreeNode left;
        public final TreeNode right;

        public TreeNode(int val) {
            this(val, null, null);
        }

        public TreeNode(int val, TreeNode left, TreeNode right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }
    }

    /**
     * Make the middle element the root: everything before it is not larger and goes into the left subtree,
     * everything after it is not smaller and goes into the right subtree, and the two halves differ in size by at
     * most one. Doing the same recursively keeps every node's two subtrees within one level of each other, so the
     * tree is height-balanced (and, in fact, as short as a tree of that size can be: the bit length of n levels,
     * i.e. 32 - Integer.numberOfLeadingZeros(n)). For an even count, the lower of the two middle elements is the
     * root.
     *
     * <p>The recursion works on index ranges, so no sub-arrays are copied, and its depth is only about log2(n).
     * Throws {@link IllegalArgumentException} if the array is not sorted (non-decreasing; equal values are
     * allowed). An empty array gives null. The input array is not modified.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(log n) of recursion, plus the O(n) tree
     */
    public static TreeNode sortedArrayToBst(int[] values) {
        for (int i = 0; i + 1 < values.length; i++) {
            if (values[i] > values[i + 1]) {
                throw new IllegalArgumentException("input must be sorted");
            }
        }
        return build(values, 0, values.length - 1);
    }

    private static TreeNode build(int[] values, int low, int high) {
        if (low > high) {
            return null;
        }
        int mid = (low + high) >>> 1;
        return new TreeNode(values[mid], build(values, low, mid - 1), build(values, mid + 1, high));
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static void inOrder(TreeNode node, List<Integer> out) {
        if (node == null) {
            return;
        }
        inOrder(node.left, out);
        out.add(node.val);
        inOrder(node.right, out);
    }

    private static List<Integer> inOrder(TreeNode node) {
        List<Integer> out = new ArrayList<>();
        inOrder(node, out);
        return out;
    }

    private static List<Integer> listOf(int[] values) {
        List<Integer> list = new ArrayList<>();
        for (int v : values) {
            list.add(v);
        }
        return list;
    }

    private static int height(TreeNode node) {
        return node == null ? 0 : 1 + Math.max(height(node.left), height(node.right));
    }

    private static boolean isBalanced(TreeNode node) {
        return node == null || (Math.abs(height(node.left) - height(node.right)) <= 1
                && isBalanced(node.left) && isBalanced(node.right));
    }

    private static boolean isBst(TreeNode node, long low, long high) {
        return node == null || (low <= node.val && node.val <= high
                && isBst(node.left, low, node.val) && isBst(node.right, node.val, high));
    }

    private static boolean isBst(TreeNode node) {
        return isBst(node, Long.MIN_VALUE, Long.MAX_VALUE);
    }

    private static String shape(TreeNode node) {
        return node == null ? "None" : "(" + node.val + ", " + shape(node.left) + ", " + shape(node.right) + ")";
    }

    public static void main(String[] args) {
        check(1, sortedArrayToBst(new int[]{}) == null, "empty array gives no tree");
        check(2, shape(sortedArrayToBst(new int[]{7})).equals("(7, None, None)"), "one element");

        String result = shape(sortedArrayToBst(new int[]{1, 2, 3}));
        check(3, result.equals("(2, (1, None, None), (3, None, None))"),
                "three elements: the middle is the root | Got: " + result);

        result = shape(sortedArrayToBst(new int[]{1, 2, 3, 4}));
        check(4, result.equals("(2, (1, None, None), (3, None, (4, None, None)))"),
                "four elements: the lower middle is the root | Got: " + result);

        result = shape(sortedArrayToBst(new int[]{1, 2, 3, 4, 5, 6, 7}));
        String expected = "(4, (2, (1, None, None), (3, None, None)), (6, (5, None, None), (7, None, None)))";
        check(5, result.equals(expected), "seven elements make a perfect tree | Got: " + result);

        List<Integer> bad = new ArrayList<>();
        for (int n = 0; n < 200; n++) {
            int[] values = new int[n];
            for (int i = 0; i < n; i++) {
                values[i] = i;
            }
            TreeNode root = sortedArrayToBst(values);
            int bitLength = 32 - Integer.numberOfLeadingZeros(n);
            if (!(inOrder(root).equals(listOf(values)) && isBst(root) && isBalanced(root)
                    && height(root) == bitLength)) {
                bad.add(n);
            }
        }
        check(6, bad.isEmpty(), "sizes 0-199: in-order equals the input, valid BST, height-balanced, and the "
                + "minimum possible height | Bad: " + bad.subList(0, Math.min(5, bad.size())));

        int[] dupes = {1, 1, 2, 2, 2, 3, 3};
        TreeNode root = sortedArrayToBst(dupes);
        check(7, inOrder(root).equals(listOf(dupes)) && isBst(root) && isBalanced(root),
                "duplicates are kept and the tree stays balanced");

        root = sortedArrayToBst(new int[]{-9, -3, 0, 5, 9});
        check(8, shape(root).equals("(0, (-9, None, (-3, None, None)), (5, None, (9, None, None)))") && isBalanced(root),
                "negative numbers | Got: " + shape(root));

        List<String> errors = new ArrayList<>();
        int[][] badInputs = {{2, 1}, {1, 3, 2}, {5, 4, 3}};
        for (int[] badInput : badInputs) {
            try {
                sortedArrayToBst(badInput);
                errors.add(Arrays.toString(badInput));
            } catch (IllegalArgumentException expectedError) {
                // expected
            }
        }
        check(9, errors.isEmpty(), "unsorted input raises IllegalArgumentException | Accepted: " + errors);

        int[] big = new int[100_000];
        for (int i = 0; i < big.length; i++) {
            big[i] = i;
        }
        root = sortedArrayToBst(big);
        check(10, height(root) == 17 && inOrder(root).equals(listOf(big)),
                "100000 elements: height 17 = ceil(log2(100001))");

        int[] original = {1, 2, 3, 4};
        sortedArrayToBst(original);
        check(11, Arrays.equals(original, new int[]{1, 2, 3, 4}), "the input is not modified");

        int[] extremes = {Integer.MIN_VALUE, -1, 0, Integer.MAX_VALUE};
        root = sortedArrayToBst(extremes);
        check(12, inOrder(root).equals(listOf(extremes)) && isBst(root) && isBalanced(root),
                "extreme int values (no overflow in comparisons or the midpoint)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
