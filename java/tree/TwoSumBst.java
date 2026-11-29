/*
 * This problem was asked by Google.
 *
 * Given the root of a binary search tree, and a target K, return two nodes
 * in the tree whose sum equals K.
 *
 * For example, given the following tree and K of 20
 *
 *     10
 *    /   \
 *  5      15
 *        /  \
 *      11    15
 *
 * Return the nodes 5 and 15
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;

public final class TwoSumBst {

    private TwoSumBst() {
    }

    /** A binary search tree node. */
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
     * An in-order traversal of a BST yields its nodes in sorted order, so the problem becomes the classic sorted
     * two-sum: one pointer at the smallest node, one at the largest, move the low pointer up when the sum is too
     * small and the high pointer down when it is too large. The two pointers always refer to different list
     * positions, so the same node is never used twice (while duplicate <em>values</em> in different nodes are
     * fine). The traversal is iterative, so deep trees are fine, and sums are computed as longs.
     *
     * <p>Returns a two-element array {lowerNode, higherNode}, or null if no pair exists.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static Node[] findTwoSum(Node root, long k) {
        List<Node> ordered = new ArrayList<>();
        Deque<Node> stack = new ArrayDeque<>();
        Node node = root;
        while (!stack.isEmpty() || node != null) {
            while (node != null) {
                stack.push(node);
                node = node.left;
            }
            node = stack.pop();
            ordered.add(node);
            node = node.right;
        }

        int lo = 0;
        int hi = ordered.size() - 1;
        while (lo < hi) {
            long total = (long) ordered.get(lo).val + ordered.get(hi).val;
            if (total == k) {
                return new Node[]{ordered.get(lo), ordered.get(hi)};
            }
            if (total < k) {
                lo++;
            } else {
                hi--;
            }
        }
        return null;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static String sortedValues(Node[] pair) {
        if (pair == null) {
            return "None";
        }
        int a = Math.min(pair[0].val, pair[1].val);
        int b = Math.max(pair[0].val, pair[1].val);
        return "[" + a + ", " + b + "]";
    }

    public static void main(String[] args) {
        Node n5 = new Node(5);
        Node n11 = new Node(11);
        Node n15b = new Node(15);
        Node n15a = new Node(15, n11, n15b);
        Node tree = new Node(10, n5, n15a);
        Set<Node> allNodes = Collections.newSetFromMap(new IdentityHashMap<>());
        Collections.addAll(allNodes, tree, n5, n11, n15a, n15b);

        Node[] result = findTwoSum(tree, 20);
        String values = sortedValues(result);
        boolean ok = values.equals("[5, 15]") && result[0] != result[1]
                && allNodes.contains(result[0]) && allNodes.contains(result[1]);
        check(1, ok, "prompt example, K=20 | Expected: [5, 15], Got: " + values);

        result = findTwoSum(tree, 100);
        check(2, result == null, "no pair sums to 100 | Expected: None, Got: " + sortedValues(result));

        result = findTwoSum(new Node(10), 20);
        check(3, result == null, "a single node can't be used twice | Expected: None, Got: " + sortedValues(result));

        Node dup = new Node(10, new Node(10), null);
        result = findTwoSum(dup, 20);
        ok = result != null && result[0] != result[1] && result[0].val + result[1].val == 20;
        check(4, ok, "two distinct nodes with equal values | Expected: a pair summing to 20");

        result = findTwoSum(tree, 21);
        values = sortedValues(result);
        check(5, values.equals("[10, 11]"), "K=21 | Expected: [10, 11], Got: " + values);

        result = findTwoSum(null, 5);
        check(6, result == null, "empty tree | Expected: None, Got: " + sortedValues(result));

        Node extremes = new Node(Integer.MAX_VALUE, new Node(Integer.MAX_VALUE - 1), null);
        check(7, findTwoSum(extremes, 4_294_967_293L) != null && findTwoSum(extremes, -2) == null,
                "sums beyond the int range are handled as longs");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
