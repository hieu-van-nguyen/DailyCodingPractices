/*
 * This problem was asked by Google.
 *
 * Given a singly linked list and an integer k, remove the kth last element
 * from the list. k is guaranteed to be smaller than the length of the list.
 *
 * The list is very long, so making more than one pass is prohibitively
 * expensive.
 *
 * Do this in constant space and in one pass.
 *
 * This problem was asked by Amazon.
 *
 * Given a linked list and an integer k, remove the k-th node from the end of the list and return the head of the list.
 *
 * k is guaranteed to be smaller than the length of the list.
 *
 * Do this in one pass.
 *
 * (The second prompt guarantees k is smaller than the length, so the head is never removed there, but removeKthFromEnd also handles k equal to the length.)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class RemoveKthFromEnd {

    private RemoveKthFromEnd() {
    }

    public static final class Node {
        public int val;
        public Node next;

        public Node(int val) {
            this(val, null);
        }

        public Node(int val, Node next) {
            this.val = val;
            this.next = next;
        }
    }

    /**
     * Two pointers separated by a k-node gap: advance {@code fast} k steps ahead first, then move {@code fast}
     * and {@code slow} together until {@code fast} falls off the end. {@code slow} then sits just before the node
     * to remove. A dummy node in front of {@code head} lets this handle removing the head itself (k equal to the
     * list length) without a special case. Precondition (as in the prompts): 1 &lt;= k &lt;= length; otherwise
     * a {@link NullPointerException} results, like the AttributeError in the Python version.
     *
     * <p>Time Complexity: O(n), single pass
     * <p>Space Complexity: O(1)
     */
    public static Node removeKthFromEnd(Node head, int k) {
        Node dummy = new Node(0, head);
        Node fast = dummy;

        for (int i = 0; i < k; i++) {
            fast = fast.next;
        }

        Node slow = dummy;
        while (fast.next != null) {
            fast = fast.next;
            slow = slow.next;
        }

        slow.next = slow.next.next;
        return dummy.next;
    }

    public static List<Integer> toList(Node head) {
        List<Integer> values = new ArrayList<>();
        while (head != null) {
            values.add(head.val);
            head = head.next;
        }
        return values;
    }

    public static Node fromList(int... values) {
        Node dummy = new Node(0);
        Node current = dummy;
        for (int v : values) {
            current.next = new Node(v);
            current = current.next;
        }
        return dummy.next;
    }

    /** Independent oracle: copy the values to a list, delete the element k from the end, and rebuild. */
    public static Node removeKthFromEndByListing(Node head, int k) {
        List<Integer> values = toList(head);
        values.remove(values.size() - k);
        Node dummy = new Node(0);
        Node current = dummy;
        for (int v : values) {
            current.next = new Node(v);
            current = current.next;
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
        int[][] inputs = {{1, 2, 3, 4, 5}, {1, 2, 3, 4, 5}, {1, 2, 3, 4, 5}, {1}, {1, 2}};
        int[] ks = {2, 1, 5, 1, 2};
        int[][] expecteds = {
            {1, 2, 3, 5},   // remove 4 (2nd from end)
            {1, 2, 3, 4},   // remove tail
            {2, 3, 4, 5},   // remove head
            {},             // remove the only node
            {2},            // remove head of a 2-node list
        };

        for (int i = 0; i < inputs.length; i++) {
            Node head = fromList(inputs[i]);
            Node resultHead = removeKthFromEnd(head, ks[i]);
            List<Integer> result = toList(resultHead);
            List<Integer> expected = toList(fromList(expecteds[i]));
            check(i + 1, result.equals(expected), "Input: " + Arrays.toString(inputs[i]) + ", k=" + ks[i]
                    + " | Expected: " + expected + ", Got: " + result);
        }

        // --- second prompt: return the head after removing the k-th node from the end ---
        Node head = fromList(1, 2, 3, 4, 5);
        Node newHead = removeKthFromEnd(head, 3);
        check(6, toList(newHead).equals(List.of(1, 2, 4, 5)) && newHead == head,
                "second prompt: the head of the list is returned (the same node when it is not the one removed) | Got: "
                        + toList(newHead));

        Random rng = new Random(398);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 1000; round++) {
            int[] values = new int[2 + rng.nextInt(11)];
            for (int i = 0; i < values.length; i++) {
                values[i] = rng.nextInt(10);
            }
            int k = 1 + rng.nextInt(values.length - 1);   // smaller than the length, as the second prompt guarantees
            if (!toList(removeKthFromEnd(fromList(values), k))
                    .equals(toList(removeKthFromEndByListing(fromList(values), k)))) {
                bad.add(Arrays.toString(values) + ", k=" + k);
            }
        }
        check(7, bad.isEmpty(), "1000 seeded random lists and k values match deleting from a list | Bad: "
                + bad.subList(0, Math.min(1, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
