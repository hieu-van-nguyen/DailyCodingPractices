/*
 * This problem was asked by Yelp.
 *
 * The horizontal distance of a binary tree node describes how far left or
 * right the node will be when the tree is printed out.
 *
 * More rigorously, we can define it as follows:
 *
 * - The horizontal distance of the root is 0.
 * - The horizontal distance of a left child is hd(parent) - 1.
 * - The horizontal distance of a right child is hd(parent) + 1.
 *
 * For example, for the following tree, hd(1) = -2, and hd(6) = 0.
 *
 *              5
 *           /     \
 *         3         7
 *       /  \      /   \
 *     1     4    6     9
 *    /                /
 *   0                8
 *
 * The bottom view of a tree, then, consists of the lowest node at each
 * horizontal distance. If there are two nodes at the same depth and
 * horizontal distance, either is acceptable.
 *
 * For this tree, for example, the bottom view could be [0, 1, 3, 6, 8, 9].
 *
 * Given the root to a binary tree, return its bottom view.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;

public final class BottomView {

    private BottomView() {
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

    private record Entry(Node node, int distance) {
    }

    /**
     * Breadth-first traversal, tracking each node's horizontal distance. Levels are visited from the top down,
     * so simply overwriting the entry for a distance with every newer node leaves the deepest node there. When
     * two nodes tie on depth and distance, the one later in left-to-right order wins (in the prompt's tree that
     * is 6, not 4, matching the prompt's sample output; either is acceptable). The result lists the values from
     * the leftmost distance to the rightmost.
     *
     * <p>Time Complexity: O(n + w log w) for w distinct distances (the sorted map)
     * <p>Space Complexity: O(n)
     */
    public static List<Integer> bottomView(Node root) {
        if (root == null) {
            return new ArrayList<>();
        }

        Map<Integer, Integer> lowest = new TreeMap<>();
        ArrayDeque<Entry> queue = new ArrayDeque<>();
        queue.add(new Entry(root, 0));
        while (!queue.isEmpty()) {
            Entry entry = queue.poll();
            lowest.put(entry.distance(), entry.node().val);
            if (entry.node().left != null) {
                queue.add(new Entry(entry.node().left, entry.distance() - 1));
            }
            if (entry.node().right != null) {
                queue.add(new Entry(entry.node().right, entry.distance() + 1));
            }
        }
        return new ArrayList<>(lowest.values());
    }

    private static void walk(Node node, int distance, int depth, Map<Integer, List<int[]>> byDistance) {
        if (node == null) {
            return;
        }
        byDistance.computeIfAbsent(distance, d -> new ArrayList<>()).add(new int[]{depth, node.val});
        walk(node.left, distance - 1, depth + 1, byDistance);
        walk(node.right, distance + 1, depth + 1, byDistance);
    }

    /**
     * Independent oracle: for every horizontal distance, ALL values at the maximum depth (a DFS records
     * (distance, depth, value) for every node). Returns the list of those sets ordered by distance.
     */
    public static List<Set<Integer>> acceptableBottomViews(Node root) {
        Map<Integer, List<int[]>> byDistance = new TreeMap<>();
        walk(root, 0, 0, byDistance);
        List<Set<Integer>> views = new ArrayList<>();
        for (List<int[]> entries : byDistance.values()) {
            int deepest = Integer.MIN_VALUE;
            for (int[] e : entries) {
                deepest = Math.max(deepest, e[0]);
            }
            Set<Integer> values = new HashSet<>();
            for (int[] e : entries) {
                if (e[0] == deepest) {
                    values.add(e[1]);
                }
            }
            views.add(values);
        }
        return views;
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

    private static Node randomTree(Random rng, int depth) {
        if (depth == 0 || rng.nextDouble() < 0.3) {
            return null;
        }
        int label = nextLabel++;
        Node left = randomTree(rng, depth - 1);
        Node right = randomTree(rng, depth - 1);
        return new Node(label, left, right);
    }

    public static void main(String[] args) {
        Node tree = new Node(5,
                new Node(3, new Node(1, new Node(0), null), new Node(4)),
                new Node(7, new Node(6), new Node(9, new Node(8), null)));
        List<Integer> result = bottomView(tree);
        check(1, result.equals(List.of(0, 1, 3, 6, 8, 9)), "prompt example | Expected: [0, 1, 3, 6, 8, 9], Got: " + result);

        List<Set<Integer>> acceptable = acceptableBottomViews(tree);
        boolean ok = acceptable.equals(List.of(Set.of(0), Set.of(1), Set.of(3), Set.of(4, 6), Set.of(8), Set.of(9)));
        check(2, ok, "the tie at distance 0 is between 4 and 6 (oracle) | Got: " + acceptable);

        check(3, bottomView(null).isEmpty(), "empty tree");
        check(4, bottomView(new Node(1)).equals(List.of(1)), "single node");

        Node leftChain = new Node(1, new Node(2, new Node(3), null), null);
        check(5, bottomView(leftChain).equals(List.of(3, 2, 1)),
                "left chain is one node per distance | Got: " + bottomView(leftChain));

        // 1 has children 2 and 3; 2's right child 4 and 3's left child 5 land on distance 0 with the root,
        // all at different depths: 4 and 5 (depth 2) hide the root and each other's tie.
        Node crossing = new Node(1, new Node(2, null, new Node(4)), new Node(3, new Node(5), null));
        result = bottomView(crossing);
        check(6, result.equals(List.of(2, 5, 3)),
                "deeper nodes hide shallower ones at the same distance; later of a tie wins | Got: " + result);

        Random rng = new Random(38);
        int bad = 0;
        for (int round = 0; round < 300; round++) {
            Node root = randomTree(rng, 5);
            List<Integer> view = bottomView(root);
            List<Set<Integer>> expectedSets = acceptableBottomViews(root);
            boolean good = view.size() == expectedSets.size();
            for (int i = 0; good && i < view.size(); i++) {
                good = expectedSets.get(i).contains(view.get(i));
            }
            if (!good) {
                bad++;
            }
        }
        check(7, bad == 0, "300 seeded random trees: every distance holds a deepest node | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
