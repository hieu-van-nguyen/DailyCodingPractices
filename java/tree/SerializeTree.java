/*
 * This problem was asked by Google.
 *
 * Given the root to a binary tree, implement serialize(root), which
 * serializes the tree into a string, and deserialize(s), which deserializes
 * the string back into the tree.
 *
 * For example, given the following Node class (Java version)
 *
 * public static final class Node {
 *     public final String val;
 *     public Node left;
 *     public Node right;
 *
 *     public Node(Object val, Node left, Node right) { ... }
 * }
 *
 * The following test should pass:
 *
 * Node node = new Node("root", new Node("left", new Node("left.left"), null), new Node("right"));
 * assert deserialize(serialize(node)).left.left.val.equals("left.left");
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Random;

public final class SerializeTree {

    private SerializeTree() {
    }

    public static final class Node {
        /** Always the string form of the value passed in (like the Python Node, which stores str(val)). */
        public final String val;
        public Node left;
        public Node right;

        public Node(Object val) {
            this(val, null, null);
        }

        public Node(Object val, Node left, Node right) {
            this.val = String.valueOf(val);
            this.left = left;
            this.right = right;
        }
    }

    /**
     * Encodes a tree to a single comma-separated string using a level-order (BFS) traversal, writing the literal
     * "None" for every missing child. The empty tree is "None". Values must not contain commas and must not be
     * the literal "None" (below the root), or they would be indistinguishable from the delimiter / the marker.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static String serialize(Node root) {
        if (root == null) {
            return "None";
        }

        List<String> nodes = new ArrayList<>();
        List<Node> pending = new ArrayList<>();   // ArrayDeque rejects nulls, so an indexed list is the queue
        pending.add(root);
        int head = 0;
        while (head < pending.size()) {
            Node node = pending.get(head++);
            if (node == null) {
                nodes.add("None");
                continue;
            }
            nodes.add(node.val);
            pending.add(node.left);
            pending.add(node.right);
        }
        return String.join(",", nodes);
    }

    /**
     * Decodes a string produced by {@link #serialize} back into a binary tree. The first value is the root; then
     * nodes are processed in the same level-order, each consuming the next two values as its left and right child
     * ("None" meaning no child; running out of values also means no child). "None" and the empty string give an
     * empty tree (null). Empty fields between commas are ignored.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static Node deserialize(String s) {
        if (s.equals("None")) {
            return null;
        }

        List<String> values = new ArrayList<>();
        for (String v : s.split(",")) {
            if (!v.isEmpty()) {
                values.add(v);
            }
        }
        if (values.isEmpty()) {
            return null;
        }

        int next = 0;
        Node root = new Node(values.get(next++));
        Deque<Node> q = new ArrayDeque<>();
        q.add(root);

        while (!q.isEmpty()) {
            Node node = q.poll();

            String leftVal = next < values.size() ? values.get(next++) : "None";
            if (!leftVal.equals("None")) {
                node.left = new Node(leftVal);
                q.add(node.left);
            } else {
                node.left = null;
            }

            String rightVal = next < values.size() ? values.get(next++) : "None";
            if (!rightVal.equals("None")) {
                node.right = new Node(rightVal);
                q.add(node.right);
            } else {
                node.right = null;
            }
        }

        return root;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** Iterative structural equality (values and shape). */
    private static boolean sameTree(Node a, Node b) {
        Deque<Node[]> stack = new ArrayDeque<>();
        stack.push(new Node[]{a, b});
        while (!stack.isEmpty()) {
            Node[] pair = stack.pop();
            if (pair[0] == null || pair[1] == null) {
                if (pair[0] != pair[1]) {
                    return false;
                }
                continue;
            }
            if (!pair[0].val.equals(pair[1].val)) {
                return false;
            }
            stack.push(new Node[]{pair[0].left, pair[1].left});
            stack.push(new Node[]{pair[0].right, pair[1].right});
        }
        return true;
    }

    private static Node randomTree(Random rng, int depth) {
        if (depth == 0 || rng.nextDouble() < 0.25) {
            return null;
        }
        int val = rng.nextInt(100) - 50;
        Node left = randomTree(rng, depth - 1);
        Node right = randomTree(rng, depth - 1);
        return new Node(val, left, right);
    }

    public static void main(String[] args) {
        // Test case 1: the prompt example.
        Node node1 = new Node("root", new Node("left", new Node("left.left"), null), new Node("right"));
        String s1 = serialize(node1);
        Node rebuilt1 = deserialize(s1);
        check(1, s1.equals("root,left,right,left.left,None,None,None,None,None"),
                "Serialized string (BFS order: root, left, right, left.left, then None placeholders): " + s1);
        check(2, rebuilt1 != null && rebuilt1.val.equals("root") && rebuilt1.left.val.equals("left")
                        && rebuilt1.right.val.equals("right") && rebuilt1.left.left != null
                        && rebuilt1.left.left.val.equals("left.left"),
                "Reconstructed tree matches expected structure (deserialize(serialize(node)).left.left.val is left.left)");

        // Test case 2: simple single node (a non-string value is stored as its string form).
        Node rebuilt2 = deserialize(serialize(new Node(1)));
        check(3, rebuilt2 != null && rebuilt2.val.equals("1") && rebuilt2.left == null && rebuilt2.right == null,
                "Single node serialization/deserialization works");

        // Test case 3: empty tree.
        String s3 = serialize(null);
        check(4, deserialize(s3) == null && s3.equals("None"), "Empty tree handled correctly");

        // Extras.
        check(5, deserialize("") == null && deserialize(",,") == null, "empty / delimiter-only strings give an empty tree");

        Random rng = new Random(21);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            Node tree = randomTree(rng, 6);
            if (!sameTree(tree, deserialize(serialize(tree)))) {
                bad++;
            }
        }
        check(6, bad == 0, "500 seeded random trees survive a serialize/deserialize round trip | Bad: " + bad);

        Node chain = null;
        for (int i = 0; i < 100_000; i++) {
            chain = new Node(i, chain, null);
        }
        check(7, sameTree(chain, deserialize(serialize(chain))), "100000-deep chain round trips (iterative)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
