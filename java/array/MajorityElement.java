/*
 * This problem was asked by MongoDB.
 *
 * Given a list of elements, find the majority element, which appears more
 * than half the time (> floor(len(lst) / 2.0)).
 *
 * You can assume that such element exists.
 *
 * For example, given [1, 2, 1, 1, 3, 4, 0], return 1.
 *
 * Erratum: the prompt's own example has no majority element under its own
 * definition -- 1 appears 3 times in 7 elements, and 3 is not > floor(7 /
 * 2) = 3. It is the most frequent element (a plurality), which is why the
 * expected answer is 1. Two functions are provided: `most_frequent`
 * reproduces the prompt's example (and equals the majority element
 * whenever one exists), and `majority_element` is the O(1)-space
 * Boyer-Moore solution for inputs that really do have a majority.
 * (In this Java port the two functions are mostFrequent and majorityElement.)
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

public final class MajorityElement {

    private MajorityElement() {
    }

    /**
     * The element with the highest count. When a true majority exists this is that element; on the prompt's
     * example (no strict majority) it still returns the intended answer, 1. Ties go to the element that appears
     * first in the list. Returns {@code null} for an empty list.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(k), where k is the number of distinct elements
     */
    public static <T> T mostFrequent(List<T> lst) {
        if (lst.isEmpty()) {
            return null;
        }
        Map<T, Integer> counts = new HashMap<>();
        int top = 0;
        for (T item : lst) {
            top = Math.max(top, counts.merge(item, 1, Integer::sum));
        }
        for (T item : lst) {
            if (counts.get(item) == top) {
                return item;
            }
        }
        return null; // unreachable: some element always has the top count
    }

    /**
     * Boyer-Moore voting. Keep a candidate and a counter: a matching element increments the counter, a different
     * one decrements it, and when the counter hits zero the next element becomes the candidate. Every decrement
     * cancels one occurrence of the candidate against one occurrence of something else; since a strict majority
     * outnumbers all other elements combined, it is the one left standing.
     *
     * <p>Only valid when a strict majority really exists, as the prompt promises; no verification pass is made,
     * so on input without one the result is just whatever candidate survives. (That is exactly why it cannot be
     * used on the prompt's example -- see the erratum above.) Returns {@code null} for an empty list.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static <T> T majorityElement(List<T> lst) {
        T candidate = null;
        int count = 0;
        for (T item : lst) {
            if (count == 0) {
                candidate = item;
            }
            count += Objects.equals(item, candidate) ? 1 : -1;
        }
        return candidate;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static <T> void checkMajority(int number, List<T> lst, T expected) {
        List<T> snapshot = new ArrayList<>(lst);
        T boyerMoore = majorityElement(lst);
        T frequent = mostFrequent(lst);
        boolean ok = Objects.equals(boyerMoore, expected) && Objects.equals(frequent, expected) && lst.equals(snapshot);
        check(number, ok, "lst=" + lst + " | Expected: " + expected + ", Boyer-Moore: " + boyerMoore
                + ", mostFrequent: " + frequent);
    }

    public static void main(String[] args) {
        List<Integer> promptExample = Arrays.asList(1, 2, 1, 1, 3, 4, 0);
        Integer result = mostFrequent(promptExample);
        check(1, Integer.valueOf(1).equals(result), "mostFrequent on the prompt's example | Expected: 1, Got: " + result);

        // Inputs that genuinely have a strict majority: both functions must agree.
        int testNumber = 1;
        checkMajority(++testNumber, Arrays.asList(5), 5);
        checkMajority(++testNumber, Arrays.asList(2, 2), 2);
        checkMajority(++testNumber, Arrays.asList(3, 3, 4), 3);
        checkMajority(++testNumber, Arrays.asList(4, 3, 3), 3);                    // majority at the end
        checkMajority(++testNumber, Arrays.asList(1, 2, 2, 1, 1), 1);              // candidate flips before settling
        checkMajority(++testNumber, Arrays.asList("a", "b", "a", "c", "a"), "a");  // non-numeric elements
        checkMajority(++testNumber, Arrays.asList(7, 7, 7, 7), 7);
        checkMajority(++testNumber, Arrays.asList(1, 2, 3, 3, 3, 3, 2, 1, 3), 3);
        checkMajority(++testNumber, Arrays.asList(0, 0, 1, 1, 0), 0);              // zero as the majority

        testNumber++;
        check(testNumber, mostFrequent(new ArrayList<Integer>()) == null, "mostFrequent on an empty list | Expected: null");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
