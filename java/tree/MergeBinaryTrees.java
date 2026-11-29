/*
 * This problem was asked by Salesforce.
 *
 * Write a program to merge two binary trees. Each node in the new tree should
 * hold a value equal to the sum of the values of the corresponding nodes of
 * the input trees.
 *
 * If only one input tree has a node in a given position, the corresponding
 * node in the new tree should match that input node.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class MergeBinaryTrees {

    private MergeBinaryTrees() {
    }

    /** Binary tree node; values are longs and sums use {@code Math.addExact}, so overflow is never silent. */
    public static final class TreeNode {
        public long val;
        public TreeNode left;
        public TreeNode right;

        public TreeNode(long val) {
            this(val, null, null);
        }

        public TreeNode(long val, TreeNode left, TreeNode right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }
    }

    /** Iterative deep copy of a whole subtree. */
    private static TreeNode copy(TreeNode node) {
        if (node == null) {
            return null;
        }
        TreeNode root = new TreeNode(node.val);
        Deque<TreeNode[]> stack = new ArrayDeque<>();
        stack.push(new TreeNode[]{node, root});
        while (!stack.isEmpty()) {
            TreeNode[] pair = stack.pop();
            TreeNode original = pair[0];
            TreeNode duplicate = pair[1];
            if (original.left != null) {
                duplicate.left = new TreeNode(original.left.val);
                stack.push(new TreeNode[]{original.left, duplicate.left});
            }
            if (original.right != null) {
                duplicate.right = new TreeNode(original.right.val);
                stack.push(new TreeNode[]{original.right, duplicate.right});
            }
        }
        return root;
    }

    /**
     * Walk both trees together, position by position. Where both have a node, create a new node holding the sum
     * of the two values and continue into each pair of children. Where only one tree has a node, the merged tree
     * gets a copy of that node's entire subtree (nothing in the other tree to add to it).
     *
     * <p>The result is a brand-new tree: it shares no nodes with either input, and the inputs are left unchanged.
     * An explicit stack replaces recursion so that very deep trees cannot overflow it.
     *
     * <p>Time Complexity: O(min(n, m)) to combine, plus O(size of the larger leftover subtrees) to copy them:
     * O(n + m) in the worst case
     * <p>Space Complexity: O(h) for the stack, plus the output
     */
    public static TreeNode mergeTrees(TreeNode first, TreeNode second) {
        if (first == null || second == null) {
            return copy(first != null ? first : second);
        }
        TreeNode root = new TreeNode(Math.addExact(first.val, second.val));
        Deque<TreeNode[]> stack = new ArrayDeque<>();
        stack.push(new TreeNode[]{first, second, root});
        while (!stack.isEmpty()) {
            TreeNode[] triple = stack.pop();
            TreeNode a = triple[0];
            TreeNode b = triple[1];
            TreeNode merged = triple[2];

            if (a.left != null && b.left != null) {
                merged.left = new TreeNode(Math.addExact(a.left.val, b.left.val));
                stack.push(new TreeNode[]{a.left, b.left, merged.left});
            } else if (a.left != null || b.left != null) {
                merged.left = copy(a.left != null ? a.left : b.left);
            }

            if (a.right != null && b.right != null) {
                merged.right = new TreeNode(Math.addExact(a.right.val, b.right.val));
                stack.push(new TreeNode[]{a.right, b.right, merged.right});
            } else if (a.right != null || b.right != null) {
                merged.right = copy(a.right != null ? a.right : b.right);
            }
        }
        return root;
    }

    /**
     * Independent view of a tree: {path: value}, where a path is a string of 'L' and 'R' moves from the root
     * ("" is the root itself).
     */
    public static Map<String, Long> valuesByPath(TreeNode root) {
        Map<String, Long> mapping = new HashMap<>();
        Deque<Object[]> stack = new ArrayDeque<>();
        if (root != null) {
            stack.push(new Object[]{"", root});
        }
        while (!stack.isEmpty()) {
            Object[] entry = stack.pop();
            String path = (String) entry[0];
            TreeNode node = (TreeNode) entry[1];
            mapping.put(path, node.val);
            if (node.left != null) {
                stack.push(new Object[]{path + "L", node.left});
            }
            if (node.right != null) {
                stack.push(new Object[]{path + "R", node.right});
            }
        }
        return mapping;
    }

    /**
     * Builds a tree from nested arrays {value, left, right} (value a Number, left/right an Object[] or null for an
     * empty side). Meant for small test trees (recursive).
     */
    public static TreeNode fromNested(Object[] spec) {
        if (spec == null) {
            return null;
        }
        return new TreeNode(((Number) spec[0]).longValue(), fromNested((Object[]) spec[1]),
                fromNested((Object[]) spec[2]));
    }

    /** The inverse of {@link #fromNested}: nested {Long value, left, right} arrays, comparable with deepEquals. */
    public static Object[] toNested(TreeNode root) {
        return root == null ? null : new Object[]{root.val, toNested(root.left), toNested(root.right)};
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Shorthand for a nested spec {value, left, right}. */
    private static Object[] n(long value, Object[] left, Object[] right) {
        return new Object[]{value, left, right};
    }

    private static boolean same(Object[] x, Object[] y) {
        return java.util.Arrays.deepEquals(x, y);
    }

    private static String show(Object[] nested) {
        return nested == null ? "None" : "(" + nested[0] + ", " + show((Object[]) nested[1]) + ", "
                + show((Object[]) nested[2]) + ")";
    }

    private static List<TreeNode> collect(TreeNode root) {
        List<TreeNode> nodes = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        if (root != null) {
            stack.push(root);
        }
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            nodes.add(node);
            if (node.left != null) {
                stack.push(node.left);
            }
            if (node.right != null) {
                stack.push(node.right);
            }
        }
        return nodes;
    }

    private static TreeNode randomTree(Random rng, int size) {
        if (size == 0) {
            return null;
        }
        TreeNode root = new TreeNode(rng.nextInt(19) - 9);
        List<TreeNode> nodes = new ArrayList<>();
        nodes.add(root);
        for (int i = 0; i < size - 1; i++) {
            while (true) {
                TreeNode parent = nodes.get(rng.nextInt(nodes.size()));
                boolean goLeft = rng.nextBoolean();
                if ((goLeft ? parent.left : parent.right) == null) {
                    TreeNode node = new TreeNode(rng.nextInt(19) - 9);
                    if (goLeft) {
                        parent.left = node;
                    } else {
                        parent.right = node;
                    }
                    nodes.add(node);
                    break;
                }
            }
        }
        return root;
    }

    public static void main(String[] args) {
        TreeNode a = fromNested(n(1, n(3, n(5, null, null), null), n(2, null, null)));
        TreeNode b = fromNested(n(2, n(1, null, n(4, null, null)), n(3, null, n(7, null, null))));
        TreeNode merged = mergeTrees(a, b);
        Object[] expected = n(3, n(4, n(5, null, null), n(4, null, null)), n(5, null, n(7, null, null)));
        check(1, same(toNested(merged), expected),
                "overlapping trees: values add, one-sided positions are copied | Expected: " + show(expected)
                        + ", Got: " + show(toNested(merged)));

        check(2, mergeTrees(null, null) == null, "two empty trees");
        TreeNode only = fromNested(n(4, n(2, null, null), null));
        boolean ok = same(toNested(mergeTrees(only, null)), toNested(only))
                && same(toNested(only), toNested(mergeTrees(null, only)));
        check(3, ok, "merging with an empty tree gives a copy of the other");

        TreeNode leftOnly = fromNested(n(1, n(2, n(3, null, null), null), null));
        TreeNode rightOnly = fromNested(n(10, null, n(20, null, n(30, null, null))));
        Object[] result = toNested(mergeTrees(leftOnly, rightOnly));
        check(4, same(result, n(11, n(2, n(3, null, null), null), n(20, null, n(30, null, null)))),
                "trees that only overlap at the root keep each other's branches | Got: " + show(result));

        Object[] snapshotA = toNested(a);
        Object[] snapshotB = toNested(b);
        merged = mergeTrees(a, b);
        Set<TreeNode> inputNodes = Collections.newSetFromMap(new IdentityHashMap<>());
        inputNodes.addAll(collect(a));
        inputNodes.addAll(collect(b));
        int shared = 0;
        for (TreeNode node : collect(merged)) {
            if (inputNodes.contains(node)) {
                shared++;
            }
        }
        check(5, same(toNested(a), snapshotA) && same(toNested(b), snapshotB) && shared == 0,
                "the inputs are unchanged and no node is shared with them | Shared: " + shared);

        TreeNode mutating = mergeTrees(only, null);
        mutating.val = 999;
        check(6, only.val == 4, "even a one-sided merge returns a copy: editing it does not touch the input");

        TreeNode same = fromNested(n(1, n(2, null, null), n(3, null, null)));
        result = toNested(mergeTrees(same, same));
        check(7, same(result, n(2, n(4, null, null), n(6, null, null))),
                "merging a tree with itself doubles every value | Got: " + show(result));

        Random rng = new Random(138);
        int bad = 0;
        for (int round = 0; round < 800; round++) {
            TreeNode first = randomTree(rng, rng.nextInt(13));
            TreeNode second = randomTree(rng, rng.nextInt(13));
            Map<String, Long> pathsA = valuesByPath(first);
            Map<String, Long> pathsB = valuesByPath(second);
            Map<String, Long> expectedPaths = new HashMap<>();
            Set<String> allPaths = new HashSet<>(pathsA.keySet());
            allPaths.addAll(pathsB.keySet());
            for (String path : allPaths) {
                expectedPaths.put(path, pathsA.getOrDefault(path, 0L) + pathsB.getOrDefault(path, 0L));
            }
            if (!valuesByPath(mergeTrees(first, second)).equals(expectedPaths)) {
                bad++;
            }
        }
        check(8, bad == 0, "800 seeded random pairs: the merged tree has a node at every position either input has, "
                + "holding the sum | Bad: " + bad);

        int length = 60_000;
        TreeNode chainA = new TreeNode(1);
        TreeNode chainB = new TreeNode(2);
        TreeNode nodeA = chainA;
        TreeNode nodeB = chainB;
        for (int i = 0; i < length; i++) {
            nodeA.left = new TreeNode(1);
            nodeB.left = new TreeNode(2);
            nodeA = nodeA.left;
            nodeB = nodeB.left;
        }
        merged = mergeTrees(chainA, chainB);
        int depth = 0;
        TreeNode walker = merged;
        while (walker.left != null) {
            depth++;
            walker = walker.left;
        }
        check(9, depth == length && walker.val == 3, "two chains of 60000 nodes merge without recursion");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
