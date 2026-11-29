/*
 * This problem was asked by Palantir.
 *
 * Typically, an implementation of in-order traversal of a binary tree has
 * O(h) space complexity, where h is the height of the tree. Write a program
 * to compute the in-order traversal of a binary tree using O(1) space
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class InorderTraversalConstantSpace {

    private InorderTraversalConstantSpace() {
    }

    /** Binary tree node; the pointers are mutable because the Morris traversal threads them temporarily. */
    public static final class Node<T> {
        public final T val;
        public Node<T> left;
        public Node<T> right;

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
     * Morris traversal. Instead of a stack, temporarily thread the tree: for a node with a left subtree, find the
     * rightmost node of that subtree (its in-order predecessor) and point its empty right pointer back at the node.
     * Reaching the node a second time through that thread shows the left subtree is finished, so visit the node,
     * remove the thread, and move right. A node without a left child is visited immediately.
     *
     * <p>Every thread is removed again before the traversal ends, so the tree is returned exactly as it was (this
     * is why the method collects a list instead of being an iterator: abandoning an iterator half way would leave
     * threads in the tree).
     *
     * <p>Time Complexity: O(n) (each edge is walked at most about twice)
     * <p>Space Complexity: O(1) extra, apart from the output list
     */
    public static <T> List<T> inorderConstantSpace(Node<T> root) {
        List<T> values = new ArrayList<>();
        Node<T> node = root;
        while (node != null) {
            if (node.left == null) {
                values.add(node.val);
                node = node.right;
                continue;
            }

            Node<T> predecessor = node.left;
            while (predecessor.right != null && predecessor.right != node) {
                predecessor = predecessor.right;
            }

            if (predecessor.right == null) {
                predecessor.right = node;          // create the thread, then go left
                node = node.left;
            } else {
                predecessor.right = null;          // left side done: remove the thread
                values.add(node.val);
                node = node.right;
            }
        }
        return values;
    }

    /** Independent oracle: the ordinary O(h)-space recursion. */
    public static <T> List<T> inorderRecursive(Node<T> node) {
        List<T> values = new ArrayList<>();
        collect(node, values);
        return values;
    }

    private static <T> void collect(Node<T> node, List<T> out) {
        if (node == null) {
            return;
        }
        collect(node.left, out);
        out.add(node.val);
        collect(node.right, out);
    }

    /** Every node's identity with the identities of its children, to prove the tree is unchanged. */
    public static Map<Node<?>, Node<?>[]> snapshot(Node<?> root) {
        Map<Node<?>, Node<?>[]> state = new IdentityHashMap<>();
        Deque<Node<?>> stack = new ArrayDeque<>();
        if (root != null) {
            stack.push(root);
        }
        while (!stack.isEmpty()) {
            Node<?> node = stack.pop();
            state.put(node, new Node<?>[]{node.left, node.right});
            if (node.left != null) {
                stack.push(node.left);
            }
            if (node.right != null) {
                stack.push(node.right);
            }
        }
        return state;
    }

    /** True if both snapshots hold the same nodes with the same child identities. */
    public static boolean sameSnapshot(Map<Node<?>, Node<?>[]> a, Map<Node<?>, Node<?>[]> b) {
        if (a.size() != b.size()) {
            return false;
        }
        for (Map.Entry<Node<?>, Node<?>[]> entry : a.entrySet()) {
            Node<?>[] other = b.get(entry.getKey());
            if (other == null || other[0] != entry.getValue()[0] || other[1] != entry.getValue()[1]) {
                return false;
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

    private static int nextLabel = 0;

    private static Node<Integer> randomTree(Random rng, int depth) {
        if (depth == 0 || rng.nextDouble() < 0.25) {
            return null;
        }
        int label = nextLabel++;
        Node<Integer> left = randomTree(rng, depth - 1);
        Node<Integer> right = randomTree(rng, depth - 1);
        return new Node<>(label, left, right);
    }

    public static void main(String[] args) {
        //        4
        //       / \
        //      2   6
        //     / \ / \
        //    1  3 5  7
        Node<Integer> tree = new Node<>(4, new Node<>(2, new Node<>(1), new Node<>(3)),
                new Node<>(6, new Node<>(5), new Node<>(7)));
        List<Integer> result = inorderConstantSpace(tree);
        check(1, result.equals(List.of(1, 2, 3, 4, 5, 6, 7)), "balanced tree | Got: " + result);

        check(2, inorderConstantSpace((Node<Integer>) null).isEmpty(), "empty tree");
        check(3, inorderConstantSpace(new Node<>(9)).equals(List.of(9)), "single node");

        Map<Node<?>, Node<?>[]> before = snapshot(tree);
        inorderConstantSpace(tree);
        check(4, sameSnapshot(snapshot(tree), before), "the tree's pointers are exactly as before (all threads removed)");

        // Not a BST: in-order is simply left, node, right.
        Node<String> odd = new Node<>("root", new Node<>("L", null, new Node<>("LR")), new Node<>("R", new Node<>("RL"), null));
        List<String> oddResult = inorderConstantSpace(odd);
        check(5, oddResult.equals(List.of("L", "LR", "root", "RL", "R")), "arbitrary values, not a search tree | Got: "
                + oddResult);

        Node<Integer> chain = null;
        for (int value = 0; value < 100000; value++) {
            chain = new Node<>(value, chain, null);           // a left-leaning chain 100000 deep
        }
        List<Integer> chainResult = inorderConstantSpace(chain);
        boolean ok = chainResult.size() == 100000;
        for (int i = 0; ok && i < chainResult.size(); i++) {
            ok = chainResult.get(i) == i;
        }
        check(6, ok, "100000-deep chain, which would overflow a recursive traversal");

        Random rng = new Random(43);
        int bad = 0;
        for (int round = 0; round < 300; round++) {
            Node<Integer> root = randomTree(rng, 6);
            Map<Node<?>, Node<?>[]> state = snapshot(root);
            if (!inorderConstantSpace(root).equals(inorderRecursive(root)) || !sameSnapshot(snapshot(root), state)) {
                bad++;
            }
        }
        check(7, bad == 0, "300 seeded random trees: same order as the recursion, structure untouched | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
