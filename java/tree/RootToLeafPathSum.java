/*
 * This problem was asked by Uber.
 *
 * Given a binary tree and an integer k, return whether there exists a root-to-leaf path that sums up to k.
 *
 * For example, given k = 18 and the following binary tree:
 *
 * ```
 *     8
 *    / \
 *   4   13
 *  / \   \
 * 2   6   19
 * ```
 *
 * Return True since the path 8 -> 4 -> 6 sums to 18
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class RootToLeafPathSum {

    private RootToLeafPathSum() {
    }

    public static final class Node {
        public int val;
        public Node left;
        public Node right;

        public Node(int val) {
            this(val, null, null);
        }

        public Node(int val, Node left, Node right) {
            this.val = val;
            this.left = left;
            this.right = right;
        }
    }

    private record Frame(Node node, long total) {
    }

    /**
     * Depth-first search carrying the sum of the path so far (iteratively, so a very deep tree cannot overflow the
     * stack). The sum is only tested at a LEAF, a node with no children, because the path must run all the way
     * from the root down to a leaf: for [8, 4] with k = 12, 8 -> 4 is a path to the node 4, but 4 is not a leaf if
     * it has children. Values may be negative, so a partial sum above k proves nothing and nothing is pruned. An
     * empty tree has no paths, so false. Path sums are accumulated in a long.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(h) for height h
     */
    public static boolean hasPathSum(Node root, long k) {
        if (root == null) {
            return false;
        }
        Deque<Frame> stack = new ArrayDeque<>();
        stack.push(new Frame(root, root.val));
        while (!stack.isEmpty()) {
            Frame frame = stack.pop();
            Node node = frame.node();
            long total = frame.total();
            if (node.left == null && node.right == null) {
                if (total == k) {
                    return true;
                }
                continue;
            }
            if (node.left != null) {
                stack.push(new Frame(node.left, total + node.left.val));
            }
            if (node.right != null) {
                stack.push(new Frame(node.right, total + node.right.val));
            }
        }
        return false;
    }

    /** Independent oracle: recursively list the sum of every root-to-leaf path (for shallow trees). */
    public static List<Long> leafPathSums(Node root) {
        List<Long> sums = new ArrayList<>();
        if (root == null) {
            return sums;
        }
        if (root.left == null && root.right == null) {
            sums.add((long) root.val);
            return sums;
        }
        for (Node child : new Node[]{root.left, root.right}) {
            for (long s : leafPathSums(child)) {
                sums.add(root.val + s);
            }
        }
        return sums;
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
        if (depth == 0 || rng.nextDouble() < 0.2) {
            return null;
        }
        int val = rng.nextInt(15) - 5;
        Node left = randomTree(rng, depth - 1);
        Node right = randomTree(rng, depth - 1);
        return new Node(val, left, right);
    }

    public static void main(String[] args) {
        Node tree = new Node(8, new Node(4, new Node(2), new Node(6)), new Node(13, null, new Node(19)));
        int[] ks = {18, 14, 40, 8, 12, 21, 0, 27};
        boolean[] expected = {true, true, true, false, false, false, false, false};
        boolean allMatch = true;
        StringBuilder got = new StringBuilder();
        for (int i = 0; i < ks.length; i++) {
            boolean r = hasPathSum(tree, ks[i]);
            allMatch &= r == expected[i];
            got.append(ks[i]).append('=').append(r).append(' ');
        }
        check(1, hasPathSum(tree, 18), "prompt example: 8 -> 4 -> 6 sums to 18 | Got: " + hasPathSum(tree, 18));
        List<Long> sorted = new ArrayList<>(leafPathSums(tree));
        java.util.Collections.sort(sorted);
        check(2, allMatch && sorted.equals(List.of(14L, 18L, 40L)),
                "the root-to-leaf sums are exactly 14, 18, 40; partial paths (8, 12, 21, 27) do not count | Got: " + got);

        check(3, !hasPathSum(null, 0), "an empty tree has no path");
        check(4, hasPathSum(new Node(5), 5) && !hasPathSum(new Node(5), 4), "a single node is a root-to-leaf path");

        tree = new Node(1, new Node(-2, new Node(1), new Node(3)), new Node(-3, new Node(-2), null));
        check(5, hasPathSum(tree, -4) && hasPathSum(tree, 2) && !hasPathSum(tree, -1),
                "negative values: 1 + -3 + -2 = -4 and 1 + -2 + 3 = 2 (no pruning on partial sums)");

        Node lopsided = new Node(10, new Node(5), null);
        check(6, hasPathSum(lopsided, 15) && !hasPathSum(lopsided, 10),
                "a node with one child is not a leaf, so 10 alone does not count");

        int testNumber = 6;
        Random rng = new Random(194);

        testNumber++;
        int bad = 0;
        String firstBad = "";
        for (int round = 0; round < 1500; round++) {
            Node random = randomTree(rng, rng.nextInt(7));
            Set<Long> sums = new TreeSet<>(leafPathSums(random));
            for (int k = -20; k < 40; k += 3) {
                if (hasPathSum(random, k) != sums.contains((long) k)) {
                    if (bad == 0) {
                        firstBad = "k=" + k + " sums=" + sums;
                    }
                    bad++;
                }
            }
        }
        check(testNumber, bad == 0, "1500 seeded random trees x 20 targets agree with the set of all path sums | Bad: "
                + bad + " " + firstBad);

        testNumber++;
        int n = 100_000;
        Node root = new Node(1);
        Node node = root;
        for (int i = 0; i < n - 1; i++) {
            node.left = new Node(1);
            node = node.left;
        }
        check(testNumber, hasPathSum(root, n) && !hasPathSum(root, n - 1),
                "a chain " + n + " nodes deep (no recursion limit)");

        // Extra: sums beyond the int range are handled exactly.
        testNumber++;
        Node big = new Node(Integer.MAX_VALUE, new Node(Integer.MAX_VALUE), null);
        check(testNumber, hasPathSum(big, 2L * Integer.MAX_VALUE) && !hasPathSum(big, -2),
                "path sums beyond the int range do not wrap around");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
