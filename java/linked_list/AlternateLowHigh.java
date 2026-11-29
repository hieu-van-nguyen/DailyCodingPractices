/*
 * This problem was asked by Fitbit.
 *
 * Given a linked list, rearrange the node values such that they appear in
 * alternating low -> high -> low -> high ... form. For example, given
 * 1 -> 2 -> 3 -> 4 -> 5, you should return 1 -> 3 -> 2 -> 5 -> 4
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class AlternateLowHigh {

    private AlternateLowHigh() {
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
     * One pass, swapping values locally. Walk the list with the position i of each node: nodes at even positions
     * must be &lt;= their successor, nodes at odd positions &gt;= their successor. When a pair is the wrong way
     * round, swap the two values. A swap never breaks the pair before it: if position i is odd and was &lt;= its
     * successor but we swap them, the new value at i is the larger one, still &gt;= the node before it (that
     * node, at an even position, was &lt;= the old value, and the new value is larger still). Only the node
     * values move, so the nodes themselves stay linked as they were, and the same list (head) is returned.
     *
     * <p>For 1 -> 2 -> 3 -> 4 -> 5 this gives exactly the prompt's 1 -> 3 -> 2 -> 5 -> 4. Equal values are
     * allowed (non-strict).
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static ListNode alternateLowHigh(ListNode head) {
        ListNode node = head;
        int position = 0;
        while (node != null && node.next != null) {
            boolean outOfOrder = position % 2 == 0 ? node.val > node.next.val : node.val < node.next.val;
            if (outOfOrder) {
                int tmp = node.val;
                node.val = node.next.val;
                node.next.val = tmp;
            }
            node = node.next;
            position++;
        }
        return head;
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

    public static boolean isAlternating(List<Integer> values) {
        for (int i = 0; i + 1 < values.size(); i++) {
            int a = values.get(i);
            int b = values.get(i + 1);
            if (i % 2 == 0 ? a > b : a < b) {
                return false;
            }
        }
        return true;
    }

    private static List<Integer> sorted(List<Integer> values) {
        List<Integer> copy = new ArrayList<>(values);
        java.util.Collections.sort(copy);
        return copy;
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
        ListNode head = fromList(1, 2, 3, 4, 5);
        List<Integer> result = toList(alternateLowHigh(head));
        check(1, result.equals(List.of(1, 3, 2, 5, 4)), "prompt example | Expected: [1, 3, 2, 5, 4], Got: " + result);

        head = fromList();
        check(2, alternateLowHigh(head) == null, "empty list");
        check(3, toList(alternateLowHigh(fromList(7))).equals(List.of(7)), "single node");

        result = toList(alternateLowHigh(fromList(5, 4, 3, 2, 1)));
        check(4, isAlternating(result) && sorted(result).equals(List.of(1, 2, 3, 4, 5)), "descending input | Got: " + result);

        result = toList(alternateLowHigh(fromList(2, 2, 2, 2)));
        check(5, result.equals(List.of(2, 2, 2, 2)), "equal values are fine | Got: " + result);

        head = fromList(3, 1, 2);
        ListNode[] nodesBefore = {head, head.next, head.next.next};
        ListNode returned = alternateLowHigh(head);
        ListNode[] nodesAfter = {returned, returned.next, returned.next.next};
        boolean ok = returned == head && nodesBefore[0] == nodesAfter[0] && nodesBefore[1] == nodesAfter[1]
                && nodesBefore[2] == nodesAfter[2] && isAlternating(toList(returned));
        check(6, ok, "only values move: same head and same node objects in the same order | Got: " + toList(returned));

        Random rng = new Random(75);
        List<List<Integer>> bad = new ArrayList<>();
        for (int round = 0; round < 500; round++) {
            int[] values = new int[rng.nextInt(13)];
            for (int i = 0; i < values.length; i++) {
                values[i] = rng.nextInt(10);
            }
            List<Integer> original = toList(fromList(values));
            List<Integer> out = toList(alternateLowHigh(fromList(values)));
            if (!isAlternating(out) || !sorted(out).equals(sorted(original))) {
                bad.add(original);
            }
        }
        check(7, bad.isEmpty(), "500 seeded random lists end low-high-low-high with the same values | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
