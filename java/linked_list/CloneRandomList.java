/*
 * This question was asked by Snapchat.
 *
 * Given the head to a singly linked list, where each node also has a
 * "random" pointer that points to anywhere in the linked list, deep clone
 * the list
 */

import java.util.ArrayList;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;

public final class CloneRandomList {

    private CloneRandomList() {
    }

    public static final class Node {
        public int val;
        public Node next;
        public Node random;

        public Node(int val) {
            this.val = val;
        }
    }

    /**
     * Two passes with an identity map from each original node to its clone. Pass 1 creates a clone (value only)
     * for every node. Pass 2 wires up each clone's {@code next} and {@code random} by translating the original's
     * pointers through the map, so every pointer in the copy refers to a node inside the copy -- never back into
     * the original list. {@code null} (end of list / no random target) maps to {@code null}.
     *
     * <p>The original list is not modified.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) for the map
     */
    public static Node cloneList(Node head) {
        if (head == null) {
            return null;
        }

        Map<Node, Node> clones = new IdentityHashMap<>();
        Node node = head;
        while (node != null) {
            clones.put(node, new Node(node.val));
            node = node.next;
        }

        clones.put(null, null);
        node = head;
        while (node != null) {
            clones.get(node).next = clones.get(node.next);
            clones.get(node).random = clones.get(node.random);
            node = node.next;
        }

        return clones.get(head);
    }

    /** Builds a list from values; randomIndices[i] is an index, or -1 for no random pointer (Python's None). */
    public static Node build(int[] values, int[] randomIndices) {
        Node[] nodes = new Node[values.length];
        for (int i = 0; i < values.length; i++) {
            nodes[i] = new Node(values[i]);
        }
        for (int i = 0; i < nodes.length; i++) {
            if (i + 1 < nodes.length) {
                nodes[i].next = nodes[i + 1];
            }
            if (randomIndices[i] >= 0) {
                nodes[i].random = nodes[randomIndices[i]];
            }
        }
        return nodes.length > 0 ? nodes[0] : null;
    }

    public static List<Node> walk(Node head) {
        List<Node> nodes = new ArrayList<>();
        while (head != null) {
            nodes.add(head);
            head = head.next;
        }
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

    public static void main(String[] args) {
        //  1 -> 2 -> 3 -> 4 with random: 1->3, 2->1, 3->3 (self), 4->None
        Node original = build(new int[]{1, 2, 3, 4}, new int[]{2, 0, 2, -1});
        List<Node> originalNodes = walk(original);
        Node clone = cloneList(original);
        List<Node> cloneNodes = walk(clone);

        List<Integer> cloneValues = new ArrayList<>();
        for (Node n : cloneNodes) {
            cloneValues.add(n.val);
        }
        check(1, cloneValues.equals(List.of(1, 2, 3, 4)), "values preserved in order");

        boolean noShared = cloneNodes.size() == originalNodes.size();
        for (int i = 0; i < cloneNodes.size() && i < originalNodes.size(); i++) {
            noShared &= cloneNodes.get(i) != originalNodes.get(i);
        }
        check(2, noShared, "no clone node is an original node");

        Map<Node, Integer> indexOfClone = new IdentityHashMap<>();
        for (int i = 0; i < cloneNodes.size(); i++) {
            indexOfClone.put(cloneNodes.get(i), i);
        }
        List<Integer> randomTargets = new ArrayList<>();
        for (Node n : cloneNodes) {
            randomTargets.add(n.random != null ? indexOfClone.get(n.random) : null);
        }
        List<Integer> expectedTargets = new ArrayList<>();
        expectedTargets.add(2);
        expectedTargets.add(0);
        expectedTargets.add(2);
        expectedTargets.add(null);
        check(3, randomTargets.equals(expectedTargets), "random pointers point INTO the clone, same shape | Expected: "
                + expectedTargets + ", Got: " + randomTargets);

        boolean leaks = false;
        for (int i = 0; i < cloneNodes.size(); i++) {
            Node c = cloneNodes.get(i);
            if (c.random != null && c.random == originalNodes.get(i).random) {
                leaks = true;
            }
        }
        check(4, !leaks, "no clone random pointer aliases an original node");

        List<Integer> originalValues = new ArrayList<>();
        for (Node n : walk(original)) {
            originalValues.add(n.val);
        }
        boolean originalIntact = originalValues.equals(List.of(1, 2, 3, 4))
                && originalNodes.get(0).random == originalNodes.get(2);
        check(5, originalIntact, "original list is unchanged");

        check(6, cloneList(null) == null, "empty list -> None (null)");

        Node single = build(new int[]{7}, new int[]{0});   // one node whose random points to itself
        Node clonedSingle = cloneList(single);
        boolean ok = clonedSingle != single && clonedSingle.random == clonedSingle;
        check(7, ok, "single node with self-random maps to the clone itself");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
