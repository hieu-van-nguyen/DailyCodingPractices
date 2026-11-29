/*
 * This problem was asked by Apple.
 *
 * Given the root of a binary tree, find the most frequent subtree sum. The
 * subtree sum of a node is the sum of all values under a node, including
 * the node itself.
 *
 * For example, given the following tree:
 *
 *   5
 *  / \
 * 2  -5
 *
 * Return 2 as it occurs twice: once as the left leaf, and once as the sum
 * of 2 + 5 - 5
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class MostFrequentSubtreeSum {

    private MostFrequentSubtreeSum() {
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
     * One post-order pass: a node's subtree sum is its value plus its children's subtree sums, so each sum is
     * computed once from already-known child results and tallied in a map (sum -> count). Iterative, so a deeply
     * skewed tree can't overflow the stack. Sums are longs (no overflow for any tree that fits in memory).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static Map<Long, Integer> subtreeSumCounts(Node root) {
        Map<Long, Integer> counts = new HashMap<>();
        if (root == null) {
            return counts;
        }

        Map<Node, Long> sums = new IdentityHashMap<>();   // node -> its subtree sum
        Deque<Object[]> stack = new ArrayDeque<>();       // {node, childrenDone}
        stack.push(new Object[]{root, Boolean.FALSE});
        while (!stack.isEmpty()) {
            Object[] frame = stack.pop();
            Node node = (Node) frame[0];
            boolean childrenDone = (Boolean) frame[1];
            if (!childrenDone) {
                stack.push(new Object[]{node, Boolean.TRUE});
                for (Node child : new Node[]{node.left, node.right}) {
                    if (child != null) {
                        stack.push(new Object[]{child, Boolean.FALSE});
                    }
                }
            } else {
                long total = node.val;
                for (Node child : new Node[]{node.left, node.right}) {
                    if (child != null) {
                        total += sums.remove(child);
                    }
                }
                sums.put(node, total);
                counts.merge(total, 1, Integer::sum);
            }
        }
        return counts;
    }

    /** All subtree sums tied for the highest frequency, sorted ascending (empty list for an empty tree). */
    public static List<Long> mostFrequentSubtreeSums(Node root) {
        Map<Long, Integer> counts = subtreeSumCounts(root);
        List<Long> best = new ArrayList<>();
        if (counts.isEmpty()) {
            return best;
        }
        int top = Collections.max(counts.values());
        for (Map.Entry<Long, Integer> entry : counts.entrySet()) {
            if (entry.getValue() == top) {
                best.add(entry.getKey());
            }
        }
        Collections.sort(best);
        return best;
    }

    /**
     * The most frequent subtree sum; if several sums tie, the smallest is returned (use
     * {@link #mostFrequentSubtreeSums} for all of them). Null for an empty tree.
     */
    public static Long mostFrequentSubtreeSum(Node root) {
        List<Long> best = mostFrequentSubtreeSums(root);
        return best.isEmpty() ? null : best.get(0);
    }

    /** Independent oracle: for every node, re-walk its whole subtree (O(n^2)). Recursive, so for shallow trees. */
    public static Map<Long, Integer> subtreeSumCountsBruteForce(Node root) {
        Map<Long, Integer> counts = new HashMap<>();
        for (Node node : nodesOf(root)) {
            long total = 0;
            for (int v : valuesUnder(node)) {
                total += v;
            }
            counts.merge(total, 1, Integer::sum);
        }
        return counts;
    }

    private static List<Integer> valuesUnder(Node node) {
        List<Integer> values = new ArrayList<>();
        if (node == null) {
            return values;
        }
        values.add(node.val);
        values.addAll(valuesUnder(node.left));
        values.addAll(valuesUnder(node.right));
        return values;
    }

    private static List<Node> nodesOf(Node node) {
        List<Node> nodes = new ArrayList<>();
        if (node == null) {
            return nodes;
        }
        nodes.add(node);
        nodes.addAll(nodesOf(node.left));
        nodes.addAll(nodesOf(node.right));
        return nodes;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Node randomTree(Random rng, int depth) {
        if (depth == 0 || rng.nextDouble() < 0.25) {
            return null;
        }
        int val = rng.nextInt(7) - 3;
        Node left = randomTree(rng, depth - 1);
        Node right = randomTree(rng, depth - 1);
        return new Node(val, left, right);
    }

    public static void main(String[] args) {
        Node tree = new Node(5, new Node(2), new Node(-5));
        Long result = mostFrequentSubtreeSum(tree);
        check(1, result != null && result == 2, "prompt example | Expected: 2, Got: " + result);

        Map<Long, Integer> counts = subtreeSumCounts(tree);
        Map<Long, Integer> expectedCounts = new HashMap<>();
        expectedCounts.put(2L, 2);
        expectedCounts.put(-5L, 1);
        check(2, counts.equals(expectedCounts), "tally is {2: 2, -5: 1} | Got: " + counts);

        check(3, mostFrequentSubtreeSum(null) == null && mostFrequentSubtreeSums(null).isEmpty(), "empty tree");
        Long single = mostFrequentSubtreeSum(new Node(9));
        check(4, single != null && single == 9, "single node");

        //      1
        //     / \
        //    2   3        sums: 2, 3, 6 each once -> tie, smallest wins
        Node tie = new Node(1, new Node(2), new Node(3));
        Long tieSingle = mostFrequentSubtreeSum(tie);
        boolean ok = mostFrequentSubtreeSums(tie).equals(List.of(2L, 3L, 6L)) && tieSingle != null && tieSingle == 2;
        check(5, ok, "ties: all returned sorted, single call returns the smallest | Got: " + mostFrequentSubtreeSums(tie));

        //       3
        //      / \
        //     1   2
        //    /     \
        //   -1      -2     sums: -1, 0, -2, 0, 3 -> 0 twice
        tree = new Node(3, new Node(1, new Node(-1), null), new Node(2, null, new Node(-2)));
        result = mostFrequentSubtreeSum(tree);
        check(6, result != null && result == 0, "zero sums from two branches | Expected: 0, Got: " + result);

        Node chain = null;
        for (int i = 0; i < 5000; i++) {
            chain = new Node(1, chain, null);
        }
        counts = subtreeSumCounts(chain);
        check(7, counts.size() == 5000 && counts.get(5000L) == 1,
                "5000-deep chain without recursion | distinct sums: " + counts.size());

        Random rng = new Random(19);
        int bad = 0;
        for (int round = 0; round < 300; round++) {
            Node root = randomTree(rng, 5);
            if (!subtreeSumCounts(root).equals(subtreeSumCountsBruteForce(root))) {
                bad++;
            }
        }
        check(8, bad == 0, "300 seeded random trees match the O(n^2) oracle | Bad: " + bad);

        // Extra: values near the int limits must not overflow the sums.
        Node extreme = new Node(Integer.MAX_VALUE, new Node(Integer.MAX_VALUE), new Node(Integer.MAX_VALUE));
        Map<Long, Integer> extremeCounts = subtreeSumCounts(extreme);
        check(9, extremeCounts.get((long) Integer.MAX_VALUE) == 2 && extremeCounts.get(3L * Integer.MAX_VALUE) == 1,
                "sums beyond the int range are kept exactly | Got: " + extremeCounts);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
