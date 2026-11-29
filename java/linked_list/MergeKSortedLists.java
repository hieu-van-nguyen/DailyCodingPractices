/*
 * This problem was asked by Google.
 *
 * Given k sorted singly linked lists, write a function to merge all the
 * lists into one sorted singly linked list.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.PriorityQueue;

public final class MergeKSortedLists {

    private MergeKSortedLists() {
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

    /** Heap entry: (value, counter, node). The counter breaks ties between equal values deterministically. */
    private record Entry(int value, int counter, ListNode node) {
    }

    /**
     * Push the head of every list into a min-heap keyed by value, always popping the smallest and pushing its
     * successor (if any) back in. Heap entries are (value, counter, node) triples -- the counter is a tiebreaker
     * so that equal values are ordered deterministically (first pushed, first popped) instead of depending on
     * the heap's arbitrary choice between equal keys; ListNode itself has no ordering. Existing nodes are
     * relinked, not copied.
     *
     * <p>Time Complexity: O(N log k), where N is the total number of nodes across all lists and k is the number
     * of lists
     * <p>Space Complexity: O(k) for the heap
     */
    public static ListNode mergeKLists(ListNode[] lists) {
        PriorityQueue<Entry> heap = new PriorityQueue<>((x, y) -> {
            int byValue = Integer.compare(x.value(), y.value());
            return byValue != 0 ? byValue : Integer.compare(x.counter(), y.counter());
        });
        int counter = 0;
        for (ListNode head : lists) {
            if (head != null) {
                heap.add(new Entry(head.val, counter, head));
                counter++;
            }
        }

        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;

        while (!heap.isEmpty()) {
            Entry entry = heap.poll();
            ListNode node = entry.node();
            tail.next = node;
            tail = node;
            if (node.next != null) {
                heap.add(new Entry(node.next.val, counter, node.next));
                counter++;
            }
        }

        return dummy.next;
    }

    public static List<Integer> toList(ListNode head) {
        List<Integer> values = new ArrayList<>();
        while (head != null) {
            values.add(head.val);
            head = head.next;
        }
        return values;
    }

    public static ListNode fromList(int... values) {
        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;
        for (int v : values) {
            tail.next = new ListNode(v);
            tail = tail.next;
        }
        return dummy.next;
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
        int[][][] listsValues = {
            {{1, 4, 5}, {1, 3, 4}, {2, 6}},
            {},
            {{}},
            {{1, 2, 3}},
            // Duplicate values spanning multiple lists -- the shape that needs the (value, counter, node)
            // tiebreaker in the heap entries.
            {{5, 5, 5}, {5, 5}, {5}},
        };
        int[][] expecteds = {
            {1, 1, 2, 3, 4, 4, 5, 6},
            {},
            {},
            {1, 2, 3},
            {5, 5, 5, 5, 5, 5},
        };

        for (int i = 0; i < listsValues.length; i++) {
            ListNode[] lists = new ListNode[listsValues[i].length];
            for (int j = 0; j < lists.length; j++) {
                lists[j] = fromList(listsValues[i][j]);
            }
            List<Integer> result = toList(mergeKLists(lists));
            List<Integer> expected = toList(fromList(expecteds[i]));
            check(i + 1, result.equals(expected), "lists=" + Arrays.deepToString(listsValues[i]) + " | Expected: "
                    + expected + ", Got: " + result);
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
