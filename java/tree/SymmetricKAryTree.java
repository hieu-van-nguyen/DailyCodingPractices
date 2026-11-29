/*
 * This problem was asked by Amazon.
 *
 * A tree is symmetric if its data and shape remain unchanged when it is
 * reflected about the root node. The following tree is an example:
 *
 *         4
 *       / | \
 *     3   5   3
 *   /           \
 * 9              9
 *
 * Given a k-ary tree, determine whether it is symmetric
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class SymmetricKAryTree {

    private SymmetricKAryTree() {
    }

    /** A k-ary tree node: a value and an ordered list of children. */
    public static final class Node {
        public final int val;
        public final List<Node> children;

        public Node(int val) {
            this(val, new ArrayList<>());
        }

        public Node(int val, List<Node> children) {
            this.val = val;
            this.children = children != null ? children : new ArrayList<>();
        }
    }

    /**
     * Reflecting a tree reverses the order of every node's children, at every level. The tree is symmetric when
     * that reflection gives back an equal tree, which means: the first child's subtree mirrors the last child's,
     * the second mirrors the second-to-last, and so on (a middle child must mirror itself). Walk matching pairs of
     * nodes with a stack: a pair must have the same value and the same number of children, and then child i of one
     * pairs with child (m - 1 - i) of the other. The root is paired with itself.
     *
     * <p>A node's children are an ordered list, so a lone child has no left or right side; the prompt's picture
     * (one 9 on the left of one 3 and one on the right of the other) is therefore a symmetric tree. An empty tree
     * (null) is symmetric.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) worst case for the stack
     */
    public static boolean isSymmetric(Node root) {
        if (root == null) {
            return true;
        }

        Deque<Node[]> stack = new ArrayDeque<>();
        stack.push(new Node[]{root, root});
        while (!stack.isEmpty()) {
            Node[] pair = stack.pop();
            Node a = pair[0];
            Node b = pair[1];
            if (a.val != b.val || a.children.size() != b.children.size()) {
                return false;
            }
            int count = a.children.size();
            for (int i = 0; i < count; i++) {
                stack.push(new Node[]{a.children.get(i), b.children.get(count - 1 - i)});
            }
        }
        return true;
    }

    /** Independent oracle: the reflected tree as a string, value(children reflected in reverse order). */
    public static String mirrorShape(Node node) {
        if (node == null) {
            return "None";
        }
        StringBuilder sb = new StringBuilder();
        sb.append('(').append(node.val).append(", (");
        for (int i = node.children.size() - 1; i >= 0; i--) {
            sb.append(mirrorShape(node.children.get(i))).append(',');
        }
        return sb.append("))").toString();
    }

    public static String plainShape(Node node) {
        if (node == null) {
            return "None";
        }
        StringBuilder sb = new StringBuilder();
        sb.append('(').append(node.val).append(", (");
        for (Node child : node.children) {
            sb.append(plainShape(child)).append(',');
        }
        return sb.append("))").toString();
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Node n(int val, Node... kids) {
        List<Node> list = new ArrayList<>();
        for (Node kid : kids) {
            list.add(kid);
        }
        return new Node(val, list);
    }

    private static Node reflect(Node node) {
        List<Node> kids = new ArrayList<>();
        for (int i = node.children.size() - 1; i >= 0; i--) {
            kids.add(reflect(node.children.get(i)));
        }
        return new Node(node.val, kids);
    }

    private static Node randomTree(Random rng, int depth, boolean symmetric) {
        int count = depth > 0 ? rng.nextInt(4) : 0;
        List<Node> kids = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            kids.add(randomTree(rng, depth - 1, false));
        }
        if (symmetric && !kids.isEmpty()) {
            List<Node> half = new ArrayList<>(kids.subList(0, kids.size() / 2));
            List<Node> combined = new ArrayList<>(half);
            if (kids.size() % 2 == 1) {
                combined.add(new Node(rng.nextInt(3), new ArrayList<>()));
            }
            for (int i = half.size() - 1; i >= 0; i--) {
                combined.add(reflect(half.get(i)));
            }
            kids = combined;
        }
        return new Node(rng.nextInt(3), kids);
    }

    public static void main(String[] args) {
        Node promptTree = n(4, n(3, n(9)), n(5), n(3, n(9)));
        check(1, isSymmetric(promptTree), "prompt example | Expected: true");

        check(2, isSymmetric(null) && isSymmetric(n(1)), "empty tree and a single node");

        Node differentValue = n(4, n(3, n(9)), n(5), n(3, n(8)));
        check(3, !isSymmetric(differentValue), "mirrored positions hold different data | Expected: false");

        Node differentShape = n(4, n(3, n(9)), n(5), n(3));
        check(4, !isSymmetric(differentShape), "mirrored nodes have different shapes | Expected: false");

        boolean ok = isSymmetric(n(4, n(3), n(5, n(1), n(1)), n(3))) && !isSymmetric(n(4, n(3), n(5, n(1), n(2)), n(3)));
        check(5, ok, "the middle child must itself be symmetric (5[1,1] yes, 5[1,2] no)");

        check(6, !isSymmetric(n(1, n(2), n(3))), "children 2 and 3 do not mirror each other | Expected: false");
        check(7, isSymmetric(n(1, n(2), n(2), n(2), n(2))), "four equal children | Expected: true");

        Node chain = n(0);
        Node node = chain;
        for (int i = 1; i < 5000; i++) {
            Node child = n(i);
            node.children.add(child);
            node = child;
        }
        check(8, isSymmetric(chain), "a 5000-deep chain of single children needs no recursion");

        Random rng = new Random(56);
        List<String> bad = new ArrayList<>();
        Set<Boolean> outcomes = new HashSet<>();
        for (int round = 0; round < 400; round++) {
            Node tree = randomTree(rng, 3, rng.nextDouble() < 0.5);
            boolean result = isSymmetric(tree);
            outcomes.add(result);
            if (result != mirrorShape(tree).equals(plainShape(tree))) {
                bad.add(plainShape(tree));
            }
        }
        ok = bad.isEmpty() && outcomes.size() == 2;
        check(9, ok, "400 seeded random trees equal the compare-with-reflected-copy oracle (both outcomes occur) | Bad: "
                + bad.subList(0, Math.min(1, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
