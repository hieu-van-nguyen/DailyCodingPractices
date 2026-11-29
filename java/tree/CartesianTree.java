/*
 * This problem was asked by Netflix.
 *
 * A Cartesian tree with sequence S is a binary tree defined by the following
 * two properties:
 *
 * - It is heap-ordered, so that each parent value is strictly less than that
 *   of its children.
 * - An in-order traversal of the tree produces nodes with values that
 *   correspond exactly to S.
 *
 * For example, given the sequence [3, 2, 6, 1, 9], the resulting Cartesian
 * tree would be:
 *
 *       1
 *     /   \
 *   2       9
 *  / \
 * 3   6
 *
 * Given a sequence S, construct the corresponding Cartesian tree
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Deque;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class CartesianTree {

    private CartesianTree() {
    }

    public static final class TreeNode {
        public final int val;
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
    }

    /**
     * Builds the tree in one left-to-right pass with a stack holding the "right spine" of the tree built so far
     * (the path from the root going right), whose values increase from bottom to top. For each new value v:
     * <ul>
     * <li>pop every spine node larger than v. The last one popped (the one highest in the tree) becomes v's LEFT
     * child: it and its whole subtree come before v in the sequence and are larger than v;</li>
     * <li>v becomes the RIGHT child of the node now on top of the stack, if any (that node is smaller than v and
     * nothing between them is);</li>
     * <li>push v.</li>
     * </ul>
     * The bottom of the stack at the end is the root. Every element is pushed and popped at most once, so this is
     * O(n), against O(n log n) or worse for repeatedly splitting at the minimum. No recursion is used, so even a
     * sorted input (a tree as deep as it is long) is fine.
     *
     * <p>Values must be distinct: "strictly less than its children" cannot be satisfied if the minimum of some part
     * appears twice (one copy would have to be a descendant of the other), so duplicates throw
     * {@link IllegalArgumentException}. An empty sequence gives null.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static TreeNode buildCartesianTree(int[] sequence) {
        Set<Integer> distinct = new HashSet<>();
        for (int value : sequence) {
            distinct.add(value);
        }
        if (distinct.size() != sequence.length) {
            throw new IllegalArgumentException("a Cartesian tree with strict heap order needs distinct values");
        }
        // The stack is a list so the bottom (the root) stays reachable at the end.
        List<TreeNode> stack = new ArrayList<>();
        for (int value : sequence) {
            TreeNode node = new TreeNode(value);
            TreeNode lastPopped = null;
            while (!stack.isEmpty() && stack.get(stack.size() - 1).val > value) {
                lastPopped = stack.remove(stack.size() - 1);
            }
            node.left = lastPopped;
            if (!stack.isEmpty()) {
                stack.get(stack.size() - 1).right = node;
            }
            stack.add(node);
        }
        return stack.isEmpty() ? null : stack.get(0);
    }

    /**
     * Independent oracle: the definition itself. The minimum is the root; what lies before it forms the left
     * subtree, what lies after it the right one.
     */
    public static TreeNode buildBySplitting(int[] sequence) {
        return split(sequence, 0, sequence.length);
    }

    private static TreeNode split(int[] sequence, int from, int to) {
        if (from >= to) {
            return null;
        }
        int position = from;
        for (int i = from + 1; i < to; i++) {
            if (sequence[i] < sequence[position]) {
                position = i;
            }
        }
        return new TreeNode(sequence[position], split(sequence, from, position), split(sequence, position + 1, to));
    }

    /** Nested tuple (value, left, right) of the tree as a string; recursive, for small trees. */
    public static String shape(TreeNode node) {
        return node == null ? "None" : "(" + node.val + ", " + shape(node.left) + ", " + shape(node.right) + ")";
    }

    /** Iterative in-order traversal (safe for very deep trees). */
    public static int[] inOrder(TreeNode root) {
        List<Integer> values = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode node = root;
        while (!stack.isEmpty() || node != null) {
            while (node != null) {
                stack.push(node);
                node = node.left;
            }
            node = stack.pop();
            values.add(node.val);
            node = node.right;
        }
        int[] result = new int[values.size()];
        for (int i = 0; i < result.length; i++) {
            result[i] = values.get(i);
        }
        return result;
    }

    /** Iterative check that every parent is strictly less than its children. */
    public static boolean isHeapOrdered(TreeNode root) {
        Deque<TreeNode> stack = new ArrayDeque<>();
        if (root != null) {
            stack.push(root);
        }
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            for (TreeNode child : new TreeNode[]{node.left, node.right}) {
                if (child != null) {
                    if (!(node.val < child.val)) {
                        return false;
                    }
                    stack.push(child);
                }
            }
        }
        return true;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static int[] range(int from, int to, int step) {
        int count = Math.max(0, (to - from + step - (step > 0 ? 1 : -1)) / step);
        int[] result = new int[count];
        for (int i = 0; i < count; i++) {
            result[i] = from + i * step;
        }
        return result;
    }

    public static void main(String[] args) {
        TreeNode tree = buildCartesianTree(new int[]{3, 2, 6, 1, 9});
        String expected = "(1, (2, (3, None, None), (6, None, None)), (9, None, None))";
        check(1, shape(tree).equals(expected), "prompt example | Expected: " + expected + ", Got: " + shape(tree));

        check(2, buildCartesianTree(new int[]{}) == null, "empty sequence gives no tree");
        check(3, shape(buildCartesianTree(new int[]{7})).equals("(7, None, None)"), "one element");

        String result = shape(buildCartesianTree(new int[]{1, 2, 3}));
        check(4, result.equals("(1, None, (2, None, (3, None, None)))"),
                "an increasing sequence leans right | Got: " + result);

        result = shape(buildCartesianTree(new int[]{3, 2, 1}));
        check(5, result.equals("(1, (2, (3, None, None), None), None)"),
                "a decreasing sequence leans left | Got: " + result);

        result = shape(buildCartesianTree(new int[]{2, 1, 3}));
        check(6, result.equals("(1, (2, None, None), (3, None, None))"), "a valley: the minimum is the root");

        List<String> errors = new ArrayList<>();
        for (int[] bad : new int[][]{{1, 1}, {3, 2, 3}, {5, 4, 5, 4}}) {
            try {
                buildCartesianTree(bad);
                errors.add(Arrays.toString(bad));
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(7, errors.isEmpty(), "duplicate values raise IllegalArgumentException | Accepted: " + errors);

        Random rng = new Random(137);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 1000; round++) {
            List<Integer> pool = new ArrayList<>();
            for (int v = -30; v < 60; v++) {
                pool.add(v);
            }
            Collections.shuffle(pool, rng);
            int[] values = pool.subList(0, rng.nextInt(15)).stream().mapToInt(Integer::intValue).toArray();
            TreeNode built = buildCartesianTree(values);
            if (!shape(built).equals(shape(buildBySplitting(values))) || !Arrays.equals(inOrder(built), values)
                    || !isHeapOrdered(built)) {
                bad.add(Arrays.toString(values));
            }
        }
        check(8, bad.isEmpty(), "1000 seeded random sequences: same tree as splitting at the minimum, in-order "
                + "equals the input, heap-ordered | Bad: " + bad.subList(0, Math.min(1, bad.size())));

        int n = 100_000;
        int[] ascendingInput = range(0, n, 1);
        int[] descendingInput = range(n, 0, -1);
        TreeNode ascending = buildCartesianTree(ascendingInput);
        TreeNode descending = buildCartesianTree(descendingInput);
        boolean ok = Arrays.equals(inOrder(ascending), ascendingInput) && isHeapOrdered(ascending)
                && Arrays.equals(inOrder(descending), descendingInput) && isHeapOrdered(descending);
        check(9, ok, "100000 sorted values give trees 100000 deep, built (and checked) without recursion");

        Set<Integer> chosen = new LinkedHashSet<>();
        while (chosen.size() < 200_000) {
            chosen.add(rng.nextInt(10_000_000));
        }
        int[] big = chosen.stream().mapToInt(Integer::intValue).toArray();
        TreeNode built = buildCartesianTree(big);
        check(10, Arrays.equals(inOrder(built), big) && isHeapOrdered(built),
                "200000 random values in a single linear pass");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
