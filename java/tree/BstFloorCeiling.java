/*
 * This problem was asked by Oracle.
 *
 * Given a binary search tree, find the floor and ceiling of a given integer.
 * The floor is the highest element in the tree less than or equal to an
 * integer, while the ceiling is the lowest element in the tree greater than
 * or equal to an integer.
 *
 * If either value does not exist, return null.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class BstFloorCeiling {

    private BstFloorCeiling() {
    }

    public static final class TreeNode {
        public int val;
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

    /** The (floor, ceiling) pair; either component is null if no such element exists. */
    public record FloorCeiling(Integer floor, Integer ceiling) {
    }

    /**
     * Walk down from the root once, remembering the best candidate seen. For the floor (the largest value
     * &lt;= x): at a node with val &lt;= x, the node is a candidate, and anything better must be larger, so go
     * right; at a node with val &gt; x, the node is too big, so go left. The ceiling is the mirror image. Both
     * searches share the same descent, so one pass finds both, and an exact match ends it early
     * (floor = ceiling = x).
     *
     * <p>Returns (floor, ceiling); either is null if no such element exists. The query may be any double (the
     * tree holds ints, so a non-integral x simply has no exact match).
     *
     * <p>Time Complexity: O(h), h = height of the tree
     * <p>Space Complexity: O(1)
     */
    public static FloorCeiling floorAndCeiling(TreeNode root, double x) {
        Integer floor = null;
        Integer ceiling = null;
        TreeNode node = root;
        while (node != null) {
            if (node.val == x) {
                return new FloorCeiling(node.val, node.val);
            }
            if (node.val < x) {
                floor = node.val;
                node = node.right;
            } else {
                ceiling = node.val;
                node = node.left;
            }
        }
        return new FloorCeiling(floor, ceiling);
    }

    /** Plain BST insertion (used to build test trees); duplicates are ignored. */
    public static TreeNode insert(TreeNode root, int value) {
        if (root == null) {
            return new TreeNode(value);
        }
        TreeNode node = root;
        while (true) {
            if (value == node.val) {
                return root;
            }
            if (value < node.val) {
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

    /** Independent oracle: flatten the tree in order and scan the sorted values. */
    public static FloorCeiling floorAndCeilingBySorting(TreeNode root, double x) {
        List<Integer> values = new ArrayList<>();
        ArrayDeque<TreeNode> stack = new ArrayDeque<>();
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
        Integer below = null;
        Integer above = null;
        for (int v : values) {
            if (v <= x && (below == null || v > below)) {
                below = v;
            }
            if (v >= x && (above == null || v < above)) {
                above = v;
            }
        }
        return new FloorCeiling(below, above);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static FloorCeiling fc(Integer floor, Integer ceiling) {
        return new FloorCeiling(floor, ceiling);
    }

    public static void main(String[] args) {
        TreeNode root = null;
        for (int value : new int[]{8, 3, 10, 1, 6, 14, 4, 7, 13}) {
            root = insert(root, value);
        }

        int[] xs = {8, 5, 2, 0, 15, 11, 14, 1, -100, 9};
        FloorCeiling[] expecteds = {
            fc(8, 8),           // exact match
            fc(4, 6),
            fc(1, 3),
            fc(null, 1),        // below everything: no floor
            fc(14, null),       // above everything: no ceiling
            fc(10, 13),
            fc(14, 14),
            fc(1, 1),
            fc(null, 1),
            fc(8, 10),
        };
        int testNumber = 0;
        for (int i = 0; i < xs.length; i++) {
            testNumber++;
            FloorCeiling result = floorAndCeiling(root, xs[i]);
            check(testNumber, result.equals(expecteds[i]),
                    "x=" + xs[i] + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        check(testNumber, floorAndCeiling(null, 5).equals(fc(null, null)), "empty tree");
        testNumber++;
        TreeNode single = new TreeNode(5);
        boolean ok = floorAndCeiling(single, 5).equals(fc(5, 5)) && floorAndCeiling(single, 4).equals(fc(null, 5))
                && floorAndCeiling(single, 6).equals(fc(5, null));
        check(testNumber, ok, "single-node tree");

        testNumber++;
        Random rng = new Random(122);
        List<Integer> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            TreeNode tree = null;
            List<Integer> pool = new ArrayList<>();
            for (int v = -20; v < 40; v++) {
                pool.add(v);
            }
            Collections.shuffle(pool, rng);
            int count = rng.nextInt(16);
            for (int i = 0; i < count; i++) {
                tree = insert(tree, pool.get(i));
            }
            for (int x = -23; x < 43; x++) {
                if (!floorAndCeiling(tree, x).equals(floorAndCeilingBySorting(tree, x))) {
                    bad.add(x);
                }
            }
        }
        check(testNumber, bad.isEmpty(),
                "300 seeded random BSTs, every x from -23 to 42: matches the flatten-and-scan oracle | Bad x: "
                        + bad.subList(0, Math.min(3, bad.size())));

        testNumber++;
        TreeNode deep = new TreeNode(0);
        TreeNode node = deep;
        for (int value = 1; value < 100_000; value++) {
            node.right = new TreeNode(value);
            node = node.right;
        }
        check(testNumber, floorAndCeiling(deep, 77_777.5).equals(fc(77_777, 77_778)),
                "a 100000-node degenerate (linked-list shaped) tree is searched without recursion");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
