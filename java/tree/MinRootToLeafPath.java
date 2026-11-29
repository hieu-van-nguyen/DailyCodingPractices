/*
 * This question was asked by Apple.
 *
 * Given a binary tree, find a minimum path sum from root to a leaf.
 *
 * For example, the minimum path in this tree is [10, 5, 1, -1], which has
 * sum 15.
 *
 *   10
 *  /  \
 * 5    5
 *  \     \
 *    2    1
 *        /
 *      -1
 */

import java.util.ArrayList;
import java.util.List;

public final class MinRootToLeafPath {

    private MinRootToLeafPath() {
    }

    public static final class Node {
        public final int val;
        public final Node left;
        public final Node right;

        public Node(int val) {
            this(val, null, null);
        }

        public Node(int val, Node left, Node right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }
    }

    /** The (sum, path) answer; {@code sum} is null and {@code path} empty for an empty tree. */
    public record Result(Long sum, List<Integer> path) {
    }

    /**
     * A leaf is a node with no children (an internal node with one child is not a leaf, so a path can't stop
     * there). Recursively, the best path from a node is its value followed by the cheaper of its children's best
     * paths (the left child wins a tie); a leaf's best path is just itself. Returns (sum, path), or (null, [])
     * for an empty tree. Sums are longs added with {@code Math.addExact}.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h) recursion depth
     */
    public static Result minRootToLeafPath(Node root) {
        if (root == null) {
            return new Result(null, List.of());
        }
        return best(root);
    }

    private static Result best(Node node) {
        if (node.left == null && node.right == null) {
            return new Result((long) node.val, List.of(node.val));
        }
        Result chosen = null;
        for (Node child : new Node[]{node.left, node.right}) {
            if (child != null) {
                Result option = best(child);
                if (chosen == null || option.sum() < chosen.sum()) {
                    chosen = option;
                }
            }
        }
        List<Integer> path = new ArrayList<>();
        path.add(node.val);
        path.addAll(chosen.path());
        return new Result(Math.addExact((long) node.val, chosen.sum()), path);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String show(Result r) {
        return "(" + r.sum() + ", " + r.path() + ")";
    }

    public static void main(String[] args) {
        //   10
        //  /  \
        // 5    5
        //  \     \
        //   2     1
        //        /
        //      -1
        Node tree = new Node(10, new Node(5, null, new Node(2)), new Node(5, null, new Node(1, new Node(-1), null)));
        Result result = minRootToLeafPath(tree);
        check(1, result.equals(new Result(15L, List.of(10, 5, 1, -1))),
                "prompt example | Expected: (15, [10, 5, 1, -1]), Got: " + show(result));

        result = minRootToLeafPath(new Node(4));
        check(2, result.equals(new Result(4L, List.of(4))), "single node | Expected: (4, [4]), Got: " + show(result));

        result = minRootToLeafPath(null);
        check(3, result.equals(new Result(null, List.of())), "empty tree | Expected: (None, []), Got: " + show(result));

        // The root has only a left child, so the path must continue down to a leaf: stopping at the root (sum 1,
        // which looks cheaper than 1+9) is not allowed because the root is not a leaf.
        Node oneChild = new Node(1, new Node(9), null);
        result = minRootToLeafPath(oneChild);
        check(4, result.equals(new Result(10L, List.of(1, 9))),
                "node with one child is not a leaf | Expected: (10, [1, 9]), Got: " + show(result));

        // Negative values make a longer path cheaper than a shorter one.
        Node negative = new Node(0, new Node(1), new Node(5, new Node(-10), null));
        result = minRootToLeafPath(negative);
        check(5, result.equals(new Result(-5L, List.of(0, 5, -10))),
                "longer path with negatives wins | Expected: (-5, [0, 5, -10]), Got: " + show(result));

        Node skewed = new Node(3, new Node(2, new Node(1), null), null);
        result = minRootToLeafPath(skewed);
        check(6, result.equals(new Result(6L, List.of(3, 2, 1))),
                "left-skewed chain | Expected: (6, [3, 2, 1]), Got: " + show(result));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
