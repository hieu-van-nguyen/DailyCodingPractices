/*
 * This problem was asked by Amazon.
 *
 * Given a linked list, remove all consecutive nodes that sum to zero. Print
 * out the remaining nodes.
 *
 * For example, suppose you are given the input 3 -> 4 -> -7 -> 5 -> -6 -> 6.
 * In this case, you should first remove 3 -> 4 -> -7, then -6 -> 6, leaving
 * only 5
 */

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class RemoveZeroSumSublists {

    private RemoveZeroSumSublists() {
    }

    /** Singly linked list node. */
    public static final class ListNode {
        public long val;
        public ListNode next;

        public ListNode(long val) {
            this(val, null);
        }

        public ListNode(long val, ListNode next) {
            this.val = val;
            this.next = next;
        }
    }

    public static ListNode fromList(long[] values) {
        ListNode head = null;
        for (int i = values.length - 1; i >= 0; i--) {
            head = new ListNode(values[i], head);
        }
        return head;
    }

    public static List<Long> toList(ListNode head) {
        List<Long> values = new ArrayList<>();
        while (head != null) {
            values.add(head.val);
            head = head.next;
        }
        return values;
    }

    /**
     * Prefix sums. If two positions of the list have the same running sum, the nodes between them add up to
     * zero and can be dropped. A dummy node in front stands for "sum 0 before the first element".
     * <ul>
     * <li>Pass 1: walk the list and remember, for each running sum, the LAST node at which it occurs (later
     * occurrences overwrite earlier ones).</li>
     * <li>Pass 2: walk again; at each node, with running sum s, link it straight to the node AFTER the last node
     * whose sum was s, which skips everything between.</li>
     * </ul>
     * Taking the LAST occurrence removes the longest zero-sum stretch at once, which also swallows stretches that
     * only appear after other removals (3, 4, -7, 5, -6, 6 ends as just 5 in one sweep). Nodes that remain are
     * the original node objects, in their original order.
     *
     * <p>The result contains no run of consecutive nodes that sums to zero. (When several different removal
     * orders are possible, the one chosen here is the leftmost-longest.) Running sums use {@code long} and are
     * exact as long as the total of absolute values fits in a long.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static ListNode removeZeroSumSublists(ListNode head) {
        ListNode dummy = new ListNode(0, head);
        Map<Long, ListNode> lastWithSum = new HashMap<>();
        long running = 0;
        ListNode node = dummy;
        while (node != null) {
            running += node.val;
            lastWithSum.put(running, node);
            node = node.next;
        }

        running = 0;
        node = dummy;
        while (node != null) {
            running += node.val;
            node.next = lastWithSum.get(running).next;
            node = node.next;
        }
        return dummy.next;
    }

    /** Text form of the remaining nodes: 'a -> b -> c', or '(empty)' if nothing is left. */
    public static String remainingText(ListNode head) {
        List<Long> values = toList(head);
        if (values.isEmpty()) {
            return "(empty)";
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < values.size(); i++) {
            if (i > 0) {
                sb.append(" -> ");
            }
            sb.append(values.get(i));
        }
        return sb.toString();
    }

    /** Prints the remaining nodes as 'a -> b -> c', or '(empty)' if nothing is left. */
    public static void printRemaining(ListNode head) {
        System.out.println(remainingText(head));
    }

    public static boolean hasZeroSumRun(List<Long> values) {
        for (int i = 0; i < values.size(); i++) {
            long sum = 0;
            for (int j = i; j < values.size(); j++) {
                sum += values.get(j);
                if (sum == 0) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Independent oracle: every list that can be reached by repeatedly deleting some consecutive run that sums to
     * zero, until no such run remains. (Different deletion orders can end in different lists.)
     */
    public static Set<List<Long>> reachableResults(long[] values) {
        Set<List<Long>> seen = new HashSet<>();
        Set<List<Long>> finals = new HashSet<>();
        Deque<List<Long>> stack = new ArrayDeque<>();
        List<Long> start = new ArrayList<>();
        for (long v : values) {
            start.add(v);
        }
        stack.push(start);
        while (!stack.isEmpty()) {
            List<Long> current = stack.pop();
            if (!seen.add(current)) {
                continue;
            }
            boolean anyMove = false;
            for (int i = 0; i < current.size(); i++) {
                long sum = 0;
                for (int j = i; j < current.size(); j++) {
                    sum += current.get(j);
                    if (sum == 0) {
                        anyMove = true;
                        List<Long> next = new ArrayList<>(current.subList(0, i));
                        next.addAll(current.subList(j + 1, current.size()));
                        stack.push(next);
                    }
                }
            }
            if (!anyMove) {
                finals.add(current);
            }
        }
        return finals;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static List<Long> listOf(long... values) {
        List<Long> result = new ArrayList<>();
        for (long v : values) {
            result.add(v);
        }
        return result;
    }

    public static void main(String[] args) {
        List<Long> first = toList(removeZeroSumSublists(fromList(new long[]{3, 4, -7, 5, -6, 6})));
        check(1, first.equals(listOf(5)), "prompt example | Expected: [5], Got: " + first);

        long[][] inputs = {
            {}, {0}, {1}, {1, -1}, {1, 2, 3}, {1, 2, -3, 3, 1}, {1, 2, 3, -3, 4}, {1, 2, 3, -3, -2}, {0, 0, 0},
            {5, -5, 7, -7, 9},
        };
        long[][] expecteds = {
            {}, {}, {1}, {}, {1, 2, 3}, {3, 1}, {1, 2, 4}, {1}, {}, {9},
        };
        int number = 1;
        for (int i = 0; i < inputs.length; i++) {
            number++;
            List<Long> result = toList(removeZeroSumSublists(fromList(inputs[i])));
            boolean ok = result.equals(listOf(expecteds[i])) && reachableResults(inputs[i]).contains(result);
            check(number, ok, Arrays.toString(inputs[i]) + " | Expected: " + Arrays.toString(expecteds[i]) + ", Got: "
                    + result);
        }

        number++;
        PrintStream original = System.out;
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        System.setOut(new PrintStream(buffer, true));
        try {
            printRemaining(removeZeroSumSublists(fromList(new long[]{3, 4, -7, 5, -6, 6, 2})));
            printRemaining(removeZeroSumSublists(fromList(new long[]{1, -1})));
        } finally {
            System.setOut(original);
        }
        String printed = buffer.toString().replace("\r\n", "\n");
        check(number, printed.equals("5 -> 2\n(empty)\n"), "the remaining nodes are printed with arrows | Got: \""
                + printed.replace("\n", "\\n") + "\"");

        number++;
        ListNode head = fromList(new long[]{1, 2, -3, 4, 5});
        List<ListNode> nodes = new ArrayList<>();
        for (ListNode walker = head; walker != null; walker = walker.next) {
            nodes.add(walker);
        }
        ListNode kept = removeZeroSumSublists(head);
        List<ListNode> keptNodes = new ArrayList<>();
        for (; kept != null; kept = kept.next) {
            keptNodes.add(kept);
        }
        check(number, keptNodes.size() == 2 && keptNodes.get(0) == nodes.get(3) && keptNodes.get(1) == nodes.get(4),
                "the surviving nodes are the original node objects, in order");

        number++;
        Random rng = new Random(120);
        List<List<Long>> bad = new ArrayList<>();
        int shrunk = 0;
        for (int round = 0; round < 1500; round++) {
            long[] values = new long[rng.nextInt(10)];
            for (int i = 0; i < values.length; i++) {
                values[i] = rng.nextInt(7) - 3;
            }
            List<Long> result = toList(removeZeroSumSublists(fromList(values)));
            if (result.size() < values.length) {
                shrunk++;
            }
            if (hasZeroSumRun(result) || !reachableResults(values).contains(result)) {
                bad.add(listOf(values));
            }
        }
        check(number, bad.isEmpty() && shrunk > 300, "1500 seeded random lists: no zero-sum run remains, and the result "
                + "is one a sequence of removals can reach (" + shrunk + " lists shrank) | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        number++;
        long[] bigValues = new long[100_001];
        for (int i = 0; i < 50_000; i++) {
            bigValues[i] = 1;
            bigValues[50_000 + i] = -1;
        }
        bigValues[100_000] = 7;
        check(number, toList(removeZeroSumSublists(fromList(bigValues))).equals(listOf(7)),
                "100001 nodes handled without recursion");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
