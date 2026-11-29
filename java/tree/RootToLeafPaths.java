/*
 * This problem was asked by Facebook.
 *
 * Given a binary tree, return all paths from the root to leaves.
 *
 * For example, given the tree:
 *
 *    1
 *   / \
 *  2   3
 *     / \
 *    4   5
 *
 * Return [[1, 2], [1, 3, 4], [1, 3, 5]].
 */

import java.util.ArrayList;
import java.util.List;

public final class RootToLeafPaths {

    private RootToLeafPaths() {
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

    /**
     * DFS carrying one shared {@code path} list: push on the way down, pop on the way back up, and snapshot a copy
     * whenever a leaf (no children) is reached. Visiting left before right yields paths in left-to-right leaf
     * order. An empty tree has no paths.
     *
     * <p>Time Complexity: O(n * h) -- each of up to n leaves copies a path of length up to h
     * <p>Space Complexity: O(h) recursion, plus the output
     */
    public static List<List<Integer>> rootToLeafPaths(Node root) {
        List<List<Integer>> paths = new ArrayList<>();
        dfs(root, new ArrayList<>(), paths);
        return paths;
    }

    private static void dfs(Node node, List<Integer> path, List<List<Integer>> paths) {
        if (node == null) {
            return;
        }
        path.add(node.val);
        if (node.left == null && node.right == null) {
            paths.add(new ArrayList<>(path));
        } else {
            dfs(node.left, path, paths);
            dfs(node.right, path, paths);
        }
        path.remove(path.size() - 1);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        //   1
        //  / \
        // 2   3
        //    / \
        //   4   5
        Node tree = new Node(1, new Node(2), new Node(3, new Node(4), new Node(5)));
        List<List<Integer>> expected1 = List.of(List.of(1, 2), List.of(1, 3, 4), List.of(1, 3, 5));
        List<List<Integer>> result1 = rootToLeafPaths(tree);
        check(1, result1.equals(expected1), "Prompt example | Expected: " + expected1 + ", Got: " + result1);

        List<List<Integer>> result2 = rootToLeafPaths(new Node(1));
        check(2, result2.equals(List.of(List.of(1))), "Single node | Expected: [[1]], Got: " + result2);

        List<List<Integer>> result3 = rootToLeafPaths(null);
        check(3, result3.isEmpty(), "Empty tree | Expected: [], Got: " + result3);

        Node chain = new Node(1, new Node(2, new Node(3), null), null);
        List<List<Integer>> result4 = rootToLeafPaths(chain);
        check(4, result4.equals(List.of(List.of(1, 2, 3))), "Left chain | Expected: [[1, 2, 3]], Got: " + result4);

        // Each returned path must be its own list -- if the shared working path were added without copying,
        // mutating one would corrupt the others (and they'd all be empty after the final removal).
        List<List<Integer>> result5 = rootToLeafPaths(tree);
        result5.get(0).add(99);
        boolean untouched = result5.get(1).equals(List.of(1, 3, 4)) && result5.get(2).equals(List.of(1, 3, 5));
        check(5, untouched, "Paths are independent lists | Got: " + result5);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
