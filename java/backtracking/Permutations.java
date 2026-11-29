/*
 * This problem was asked by Microsoft.
 *
 * Given a number in the form of a list of digits, return all possible
 * permutations.
 *
 * For example, given [1,2,3], return [[1,2,3],[1,3,2],[2,1,3],[2,3,1],
 * [3,1,2],[3,2,1]].
 */

import java.util.ArrayList;
import java.util.List;

public final class Permutations {

    private Permutations() {
    }

    /**
     * Backtracking: build each permutation one position at a time, at each step choosing an unused digit (tracked
     * by a {@code used} array rather than removing from the input, so the original order is preserved for
     * choosing digits in input order) and recursing into the remaining positions. Choosing digits in their
     * original left-to-right order at every step produces the permutations in lexicographic order for free when
     * the input itself is already sorted. An empty input yields a list holding one empty permutation.
     *
     * <p>Time Complexity: O(n * n!) -- n! permutations, each O(n) to build
     * <p>Space Complexity: O(n) recursion depth, plus O(n * n!) for the output
     */
    public static <T> List<List<T>> permutations(List<T> digits) {
        List<List<T>> result = new ArrayList<>();
        backtrack(digits, new ArrayList<>(), new boolean[digits.size()], result);
        return result;
    }

    private static <T> void backtrack(List<T> digits, List<T> current, boolean[] used, List<List<T>> result) {
        if (current.size() == digits.size()) {
            result.add(new ArrayList<>(current));
            return;
        }
        for (int i = 0; i < digits.size(); i++) {
            if (!used[i]) {
                used[i] = true;
                current.add(digits.get(i));
                backtrack(digits, current, used, result);
                current.remove(current.size() - 1);
                used[i] = false;
            }
        }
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
        List<List<Integer>> result1 = permutations(List.of(1, 2, 3));
        List<List<Integer>> expected1 = List.of(List.of(1, 2, 3), List.of(1, 3, 2), List.of(2, 1, 3),
                List.of(2, 3, 1), List.of(3, 1, 2), List.of(3, 2, 1));
        check(1, result1.equals(expected1), "permutations([1,2,3]) | Expected: " + expected1 + ", Got: " + result1);

        List<List<Integer>> result2 = permutations(List.<Integer>of());
        check(2, result2.equals(List.of(List.of())), "permutations([]) | Expected: [[]], Got: " + result2);

        List<List<Integer>> result3 = permutations(List.of(7));
        check(3, result3.equals(List.of(List.of(7))), "permutations([7]) | Expected: [[7]], Got: " + result3);

        List<List<Integer>> result4 = permutations(List.of(1, 2));
        List<List<Integer>> expected4 = List.of(List.of(1, 2), List.of(2, 1));
        check(4, result4.equals(expected4), "permutations([1,2]) | Expected: " + expected4 + ", Got: " + result4);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
