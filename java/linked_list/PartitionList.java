/*
 * This problem was asked by LinkedIn.
 *
 * Given a linked list of numbers and a pivot k, partition the linked list
 * so that all nodes less than k come before nodes greater than or equal to
 * k.
 *
 * For example, given the linked list 5 -> 1 -> 8 -> 0 -> 3 and k = 3, the
 * solution could be 1 -> 0 -> 5 -> 8 -> 3
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class PartitionList {

    private PartitionList() {
    }

    public static final class ListNode {
        public int val;
        public ListNode next;

        public ListNode(int val) {
            this(val, null);
        }

        public ListNode(int val, ListNode next) {
            this.val = val;
            this.next = next;
        }
    }

    /**
     * Build two chains while walking the list once: nodes with val &lt; k go onto {@code before}, the rest onto
     * {@code after}, each appended at its tail, then the two chains are joined. Appending in order makes the
     * partition stable: nodes keep their original relative order inside each group, which gives exactly the
     * prompt's 1 -> 0 -> 5 -> 8 -> 3. Nodes are relinked, not copied, and the tail of {@code after} is cut so no
     * cycle is left behind.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static ListNode partition(ListNode head, int k) {
        ListNode beforeHead = new ListNode(0);   // dummy heads
        ListNode afterHead = new ListNode(0);
        ListNode before = beforeHead;
        ListNode after = afterHead;

        ListNode node = head;
        while (node != null) {
            if (node.val < k) {
                before.next = node;
                before = node;
            } else {
                after.next = node;
                after = node;
            }
            node = node.next;
        }

        after.next = null;
        before.next = afterHead.next;
        return beforeHead.next;
    }

    public static ListNode fromList(int... values) {
        ListNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            head = new ListNode(values[i], head);
        }
        return head;
    }

    public static List<Integer> toList(ListNode head) {
        List<Integer> values = new ArrayList<>();
        while (head != null) {
            values.add(head.val);
            head = head.next;
        }
        return values;
    }

    private static List<ListNode> nodes(ListNode head) {
        List<ListNode> nodes = new ArrayList<>();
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
        int[][] inputs = {
            {5, 1, 8, 0, 3},
            {},
            {1, 2, 3},              // everything is smaller
            {4, 5, 6},              // nothing is smaller
            {3, 3, 3},              // equal to the pivot goes after
            {3, 1, 2},
            {1},
            {9, 1, 9, 1, 5, 0},     // stable within each group
        };
        int[] ks = {3, 3, 10, 1, 3, 3, 1, 5};
        int[][] expecteds = {
            {1, 0, 5, 8, 3}, {}, {1, 2, 3}, {4, 5, 6}, {3, 3, 3}, {1, 2, 3}, {1}, {1, 1, 0, 9, 9, 5},
        };

        int number = 0;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            List<Integer> result = toList(partition(fromList(inputs[i]), ks[i]));
            List<Integer> expected = toList(fromList(expecteds[i]));
            check(number, result.equals(expected), java.util.Arrays.toString(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + expected + ", Got: " + result);
        }

        number++;
        ListNode head = fromList(5, 1, 8, 0, 3);
        Set<ListNode> originals = Collections.newSetFromMap(new IdentityHashMap<>());
        originals.addAll(nodes(head));
        List<ListNode> resultNodes = nodes(partition(head, 3));
        Set<ListNode> resultSet = Collections.newSetFromMap(new IdentityHashMap<>());
        resultSet.addAll(resultNodes);
        boolean ok = resultSet.equals(originals) && resultNodes.size() == 5;
        check(number, ok, "the same node objects are relinked, none lost or duplicated");

        number++;
        Random rng = new Random(34);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            int[] values = new int[rng.nextInt(11)];
            for (int i = 0; i < values.length; i++) {
                values[i] = rng.nextInt(10);
            }
            int k = rng.nextInt(11);
            List<Integer> expected = new ArrayList<>();   // stable oracle
            for (int v : values) {
                if (v < k) {
                    expected.add(v);
                }
            }
            for (int v : values) {
                if (v >= k) {
                    expected.add(v);
                }
            }
            if (!toList(partition(fromList(values), k)).equals(expected)) {
                bad.add(java.util.Arrays.toString(values) + ", k=" + k);
            }
        }
        check(number, bad.isEmpty(), "300 seeded random lists match the stable-partition oracle | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
