/*
 * This problem was asked by Microsoft.
 *
 * Print the nodes in a binary tree level-wise. For example, the following
 * should print 1, 2, 3, 4, 5.
 *
 *   1
 *  / \
 * 2   3
 *    / \
 *   4   5
 */

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Queue;
import java.util.stream.Collectors;

public final class LevelOrderTraversal {

    private LevelOrderTraversal() {
    }

    public static final class Node<T> {
        public final T val;
        public final Node<T> left;
        public final Node<T> right;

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
     * Breadth-first traversal that processes one whole level per loop iteration, returning a list of levels
     * (each a list of values, left to right). An empty tree gives an empty list.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(w), where w is the maximum width of the tree
     */
    public static <T> List<List<T>> levelOrder(Node<T> root) {
        List<List<T>> levels = new ArrayList<>();
        if (root == null) {
            return levels;
        }

        Queue<Node<T>> queue = new ArrayDeque<>();
        queue.add(root);
        while (!queue.isEmpty()) {
            List<T> level = new ArrayList<>();
            for (int remaining = queue.size(); remaining > 0; remaining--) {
                Node<T> node = queue.remove();
                level.add(node.val);
                if (node.left != null) {
                    queue.add(node.left);
                }
                if (node.right != null) {
                    queue.add(node.right);
                }
            }
            levels.add(level);
        }
        return levels;
    }

    /** Prints the values level by level on one line, separated by ", " (e.g. "1, 2, 3, 4, 5"). */
    public static <T> void printLevelOrder(Node<T> root) {
        String flat = levelOrder(root).stream()
                .flatMap(List::stream)
                .map(String::valueOf)
                .collect(Collectors.joining(", "));
        System.out.print(flat + "\n");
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
        Node<Integer> tree = new Node<>(1, new Node<>(2), new Node<>(3, new Node<>(4), new Node<>(5)));

        List<List<Integer>> result1 = levelOrder(tree);
        check(1, result1.equals(List.of(List.of(1), List.of(2, 3), List.of(4, 5))),
                "Levels | Expected: [[1], [2, 3], [4, 5]], Got: " + result1);

        List<Integer> flat = new ArrayList<>();
        for (List<Integer> level : result1) {
            flat.addAll(level);
        }
        check(2, flat.equals(List.of(1, 2, 3, 4, 5)), "Flattened order | Expected: [1, 2, 3, 4, 5], Got: " + flat);

        List<List<Integer>> result3 = levelOrder(null);
        check(3, result3.isEmpty(), "Empty tree | Expected: [], Got: " + result3);

        PrintStream original = System.out;
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        try {
            System.setOut(new PrintStream(buffer, true));
            printLevelOrder(tree);
        } finally {
            System.setOut(original);
        }
        String printed = buffer.toString();
        check(4, printed.equals("1, 2, 3, 4, 5\n"),
                "Printed output | Expected: '1, 2, 3, 4, 5\\n', Got: '" + printed.replace("\n", "\\n") + "'");

        List<List<Integer>> result5 = levelOrder(new Node<>(9));
        check(5, result5.equals(List.of(List.of(9))), "Single node | Expected: [[9]], Got: " + result5);

        Node<Integer> chain = new Node<>(1, new Node<>(2, new Node<>(3), null), null);
        List<List<Integer>> result6 = levelOrder(chain);
        check(6, result6.equals(List.of(List.of(1), List.of(2), List.of(3))),
                "Left-skewed chain | Expected: [[1], [2], [3]], Got: " + result6);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
