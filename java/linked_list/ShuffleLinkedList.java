/*
 * This problem was asked by Apple.
 *
 * Given a linked list, uniformly shuffle the nodes. What if we want to
 * prioritize space over time?
 */

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.function.BiFunction;

public final class ShuffleLinkedList {

    private ShuffleLinkedList() {
    }

    /** Singly linked list node. */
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

    public static ListNode fromList(int[] values) {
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

    /**
     * Time first: copy the node references into an array, run a Fisher-Yates shuffle (for i from the end, swap
     * with a uniformly random index 0..i), and relink the nodes in the new order. Every one of the n! orders is
     * equally likely. The nodes themselves are reused, not copied.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n) for the array of nodes
     */
    public static ListNode shuffleFast(ListNode head, Random rng) {
        List<ListNode> nodes = new ArrayList<>();
        while (head != null) {
            nodes.add(head);
            head = head.next;
        }
        for (int i = nodes.size() - 1; i > 0; i--) {
            int j = rng.nextInt(i + 1);
            ListNode tmp = nodes.get(i);
            nodes.set(i, nodes.get(j));
            nodes.set(j, tmp);
        }
        for (int i = 0; i + 1 < nodes.size(); i++) {
            nodes.get(i).next = nodes.get(i + 1);
        }
        if (!nodes.isEmpty()) {
            nodes.get(nodes.size() - 1).next = null;
        }
        return nodes.isEmpty() ? null : nodes.get(0);
    }

    private static int length(ListNode head) {
        int count = 0;
        while (head != null) {
            count++;
            head = head.next;
        }
        return count;
    }

    /** Cuts the list after {@code count} nodes (count at least 1); returns the head of the remainder. */
    private static ListNode split(ListNode head, int count) {
        for (int i = 0; i < count - 1; i++) {
            head = head.next;
        }
        ListNode rest = head.next;
        head.next = null;
        return rest;
    }

    /**
     * Interleaves two lists uniformly at random: take the next node from {@code a} with probability (nodes left
     * in a) / (nodes left in both). Each of the C(lengthA + lengthB, lengthA) ways to interleave is then equally
     * likely.
     */
    private static ListNode randomMerge(ListNode a, ListNode b, int lengthA, int lengthB, Random rng) {
        ListNode dummy = new ListNode(0);
        ListNode tail = dummy;
        while (lengthA > 0 && lengthB > 0) {
            if (rng.nextInt(lengthA + lengthB) < lengthA) {
                tail.next = a;
                a = a.next;
                lengthA--;
            } else {
                tail.next = b;
                b = b.next;
                lengthB--;
            }
            tail = tail.next;
        }
        tail.next = lengthA > 0 ? a : b;
        return dummy.next;
    }

    private static ListNode shuffleSized(ListNode head, int length, Random rng) {
        if (length < 2) {
            return head;
        }
        int half = length / 2;
        ListNode rest = split(head, half);
        ListNode left = shuffleSized(head, half, rng);
        ListNode right = shuffleSized(rest, length - half, rng);
        return randomMerge(left, right, half, length - half, rng);
    }

    /**
     * Space first: no array. Shuffle like a merge sort, a "random riffle": split the list in half, shuffle each
     * half recursively, then merge the two halves by choosing the next node from the left half with probability
     * leftRemaining / (leftRemaining + rightRemaining). This is uniform: by induction each half is a uniformly
     * random order of its own nodes, the merge is a uniformly random interleaving, and every final order arises
     * from exactly one (split, orders, interleaving) combination, so all n! orders have equal probability.
     *
     * <p>Only a handful of pointers and the O(log n) recursion stack are used (the nodes are relinked in place),
     * at the price of O(n log n) time.
     *
     * <p>Time Complexity: O(n log n)
     * <p>Space Complexity: O(log n) for the recursion
     */
    public static ListNode shuffleLowSpace(ListNode head, Random rng) {
        return shuffleSized(head, length(head), rng);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static long factorial(int n) {
        long result = 1;
        for (int i = 2; i <= n; i++) {
            result *= i;
        }
        return result;
    }

    public static void main(String[] args) {
        String[] names = {"fast", "low-space"};
        List<BiFunction<ListNode, Random, ListNode>> shuffles = List.of(
                ShuffleLinkedList::shuffleFast, ShuffleLinkedList::shuffleLowSpace);

        for (int s = 0; s < 2; s++) {
            Random rng = new Random(144);
            int[] values = new int[10];
            for (int i = 0; i < 10; i++) {
                values[i] = i;
            }
            ListNode head = fromList(values);
            Set<ListNode> nodes = Collections.newSetFromMap(new IdentityHashMap<>());
            for (ListNode walker = head; walker != null; walker = walker.next) {
                nodes.add(walker);
            }
            ListNode result = shuffles.get(s).apply(head, rng);
            Set<ListNode> shuffledNodes = Collections.newSetFromMap(new IdentityHashMap<>());
            ListNode last = null;
            int count = 0;
            for (ListNode walker = result; walker != null; walker = walker.next) {
                shuffledNodes.add(walker);
                last = walker;
                count++;
            }
            List<Integer> sorted = toList(result);
            Collections.sort(sorted);
            List<Integer> expectedSorted = new ArrayList<>();
            for (int v : values) {
                expectedSorted.add(v);
            }
            boolean ok = sorted.equals(expectedSorted) && count == 10 && shuffledNodes.equals(nodes)
                    && last != null && last.next == null;
            check(s + 1, ok, names[s] + ": the same ten nodes come back, each exactly once, ending with null | Got: "
                    + toList(result));
        }

        int number = 2;
        for (int s = 0; s < 2; s++) {
            number++;
            boolean ok = shuffles.get(s).apply(null, new Random(1)) == null
                    && toList(shuffles.get(s).apply(fromList(new int[]{7}), new Random(1))).equals(List.of(7));
            check(number, ok, names[s] + ": empty and single-node lists");
        }

        for (int s = 0; s < 2; s++) {
            for (int n = 3; n <= 5; n++) {
                number++;
                Random rng = new Random(145 + n);
                int[] base = new int[n];
                for (int i = 0; i < n; i++) {
                    base[i] = i;
                }
                long factorial = factorial(n);
                long trials = 3000 * factorial;
                Map<List<Integer>, Integer> counts = new HashMap<>();
                for (long t = 0; t < trials; t++) {
                    counts.merge(toList(shuffles.get(s).apply(fromList(base), rng)), 1, Integer::sum);
                }
                double expected = (double) trials / factorial;
                double worst = 0;
                for (int c : counts.values()) {
                    worst = Math.max(worst, Math.abs(c - expected) / expected);
                }
                Set<List<Integer>> permutations = new HashSet<>();
                permute(new ArrayList<>(), new boolean[n], n, permutations);
                boolean ok = counts.size() == factorial && counts.keySet().equals(permutations) && worst < 0.12;
                check(number, ok, names[s] + ": n = " + n + ", all " + factorial + " orders occur, each within 12% of "
                        + (long) expected + " of " + trials + " shuffles (worst deviation "
                        + String.format("%.1f%%", worst * 100) + ")");
            }
        }

        number++;
        int[] bigValues = new int[100_000];
        for (int i = 0; i < bigValues.length; i++) {
            bigValues[i] = i;
        }
        ListNode result = shuffleLowSpace(fromList(bigValues), new Random(1));
        List<Integer> sorted = toList(result);
        Collections.sort(sorted);
        boolean ok = sorted.size() == bigValues.length;
        for (int i = 0; ok && i < bigValues.length; i++) {
            ok = sorted.get(i) == i;
        }
        check(number, ok, "the low-space shuffle handles 100000 nodes (recursion depth only about 17)");

        if (failures > 0) {
            System.exit(1);
        }
    }

    private static void permute(List<Integer> current, boolean[] used, int n, Set<List<Integer>> out) {
        if (current.size() == n) {
            out.add(new ArrayList<>(current));
            return;
        }
        for (int i = 0; i < n; i++) {
            if (!used[i]) {
                used[i] = true;
                current.add(i);
                permute(current, used, n, out);
                current.remove(current.size() - 1);
                used[i] = false;
            }
        }
    }
}
