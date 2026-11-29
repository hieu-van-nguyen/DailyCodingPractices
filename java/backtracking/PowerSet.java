/*
 * This problem was asked by Google.
 *
 * The power set of a set is the set of all its subsets. Write a function
 * that, given a set, generates its power set.
 *
 * For example, given the set {1, 2, 3}, it should return
 * {{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}}.
 *
 * You may also use a list or array to represent a set.
 */

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class PowerSet {

    private PowerSet() {
    }

    /**
     * Iterative doubling: starting from just the empty subset, each new element doubles the collection of
     * subsets built so far by adding a copy of every existing subset with that element appended. The input
     * is read in iteration order and is not modified; each subset keeps that order.
     *
     * <p>Time Complexity: O(n * 2^n) (2^n subsets, each up to size n)
     * <p>Space Complexity: O(n * 2^n) for the output
     */
    public static <T> List<List<T>> powerSet(Iterable<T> elements) {
        List<List<T>> subsets = new ArrayList<>();
        subsets.add(new ArrayList<>());
        for (T elem : elements) {
            int size = subsets.size();
            for (int i = 0; i < size; i++) {
                List<T> extended = new ArrayList<>(subsets.get(i));
                extended.add(elem);
                subsets.add(extended);
            }
        }
        return subsets;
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
        List<List<Integer>> inputs = List.of(List.of(1, 2, 3), List.of(), List.of(1));
        List<Set<Set<Integer>>> expected = List.of(
                Set.of(Set.of(), Set.of(1), Set.of(2), Set.of(3), Set.of(1, 2), Set.of(1, 3), Set.of(2, 3),
                        Set.of(1, 2, 3)),
                Set.of(Set.of()),
                Set.of(Set.of(), Set.of(1)));
        for (int i = 0; i < inputs.size(); i++) {
            List<Integer> elements = inputs.get(i);
            List<List<Integer>> result = powerSet(elements);
            Set<Set<Integer>> got = new HashSet<>();
            for (List<Integer> subset : result) {
                got.add(new HashSet<>(subset));
            }
            boolean countOk = result.size() == (1 << elements.size());
            check(i + 1, got.equals(expected.get(i)) && countOk,
                    "Input: " + elements + " | Expected " + (1 << elements.size()) + " subsets, Got " + result.size());
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
