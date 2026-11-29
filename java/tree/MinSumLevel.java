/*
 * This problem was asked by Facebook.
 *
 * Given a binary tree, return the level of the tree with minimum sum.
 */

import java.util.ArrayDeque;
import java.util.Deque;

public final class MinSumLevel {

    private MinSumLevel() {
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
     * Level-order traversal, summing each level as it is drained. Levels are numbered from 0 at the root. Node
     * values may be negative, so a deeper level can easily beat a shallower one. On a tie the shallowest level is
     * returned. An empty tree has no levels, so returns null. Level sums are accumulated in a long, which cannot
     * overflow for any tree that fits in memory.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(w), where w is the maximum width of the tree
     */
    public static Integer minSumLevel(Node root) {
        if (root == null) {
            return null;
        }

        int bestLevel = 0;
        Long bestSum = null;
        int level = 0;
        Deque<Node> queue = new ArrayDeque<>();
        queue.add(root);
        while (!queue.isEmpty()) {
            long levelSum = 0;
            for (int remaining = queue.size(); remaining > 0; remaining--) {
                Node node = queue.poll();
                levelSum += node.val;
                if (node.left != null) {
                    queue.add(node.left);
                }
                if (node.right != null) {
                    queue.add(node.right);
                }
            }
            if (bestSum == null || levelSum < bestSum) {
                bestLevel = level;
                bestSum = levelSum;
            }
            level++;
        }

        return bestLevel;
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
        String[] names = {
            "minimum at the root",                      // sums by level: [1, 5, 9]
            "negative values, middle level wins",       // sums by level: [10, -3, -2]
            "deepest level wins",                       // sums by level: [1, -2, -9]
            "tie returns shallowest",                   // sums by level: [2, 2]
            "empty tree",
            "single node",
        };
        Node[] trees = {
            new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3)),
            new Node(10, new Node(-5, new Node(-3), null), new Node(2, new Node(1), null)),
            new Node(1, new Node(-2, new Node(-9), null), null),
            new Node(2, new Node(1), new Node(1)),
            null,
            new Node(7),
        };
        Integer[] expected = {0, 1, 2, 0, null, 0};

        int number = 0;
        for (int i = 0; i < trees.length; i++) {
            number++;
            Integer result = minSumLevel(trees[i]);
            boolean ok = result == null ? expected[i] == null : result.equals(expected[i]);
            check(number, ok, names[i] + " | Expected: " + expected[i] + ", Got: " + result);
        }

        // Extreme values: level sums beyond the int range must not wrap around.
        number++;
        Node wide = new Node(0, new Node(Integer.MAX_VALUE), new Node(Integer.MAX_VALUE));
        Node extremeLow = new Node(0, new Node(Integer.MIN_VALUE, new Node(Integer.MIN_VALUE), new Node(Integer.MIN_VALUE)),
                new Node(Integer.MIN_VALUE));
        Integer highResult = minSumLevel(wide);
        Integer lowResult = minSumLevel(extremeLow);
        check(number, highResult != null && highResult == 0 && lowResult != null && lowResult == 1,
                "sums beyond the int range do not overflow | Got: " + highResult + ", " + lowResult);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
