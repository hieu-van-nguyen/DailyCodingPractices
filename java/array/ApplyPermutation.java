/*
 * This problem was asked by Twitter.
 *
 * A permutation can be specified by an array P, where P[i] represents the
 * location of the element at i in the permutation. For example, [2, 1, 0]
 * represents the permutation where elements at the index 0 and 2 are
 * swapped.
 *
 * Given an array and a permutation, apply the permutation to the array. For
 * example, given the array ["a", "b", "c"] and the permutation [2, 1, 0],
 * return ["c", "b", "a"]
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class ApplyPermutation {

    private ApplyPermutation() {
    }

    /**
     * Applies the permutation to the items and returns a new list.
     *
     * <p>Reading: permutation[i] is the NEW position of the element currently at index i, so
     * result[permutation[i]] = items[i]. (The prompt's example [2, 1, 0] is its own inverse, so it cannot
     * distinguish this from the opposite reading "result[i] = items[permutation[i]]". They differ for cycles:
     * with ["a", "b", "c"] and [1, 2, 0] this reading gives ["c", "a", "b"], the other gives ["b", "c", "a"].
     * The wording "location of the element at i" supports the reading used here.)
     *
     * <p>The input list is not modified. Throws IllegalArgumentException if the lengths differ or the
     * permutation is not a rearrangement of 0..n-1.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(n)
     */
    public static <T> List<T> applyPermutation(List<T> items, int[] permutation) {
        int n = items.size();
        if (permutation.length != n || !isRearrangement(permutation)) {
            throw new IllegalArgumentException("permutation must contain each index 0..n-1 exactly once");
        }

        List<T> result = new ArrayList<>(Collections.<T>nCopies(n, null));
        for (int i = 0; i < n; i++) {
            result.set(permutation[i], items.get(i));
        }
        return result;
    }

    private static boolean isRearrangement(int[] permutation) {
        boolean[] seen = new boolean[permutation.length];
        for (int destination : permutation) {
            if (destination < 0 || destination >= permutation.length || seen[destination]) {
                return false;
            }
            seen[destination] = true;
        }
        return true;
    }

    /**
     * The permutation that undoes {@code permutation}: inverse[permutation[i]] = i.
     */
    public static int[] invertPermutation(int[] permutation) {
        int[] inverse = new int[permutation.length];
        for (int i = 0; i < permutation.length; i++) {
            inverse[permutation[i]] = i;
        }
        return inverse;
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
        List<String> result = applyPermutation(List.of("a", "b", "c"), new int[]{2, 1, 0});
        check(1, result.equals(List.of("c", "b", "a")), "prompt example | Expected: [c, b, a], Got: " + result);

        result = applyPermutation(List.of("a", "b", "c"), new int[]{1, 2, 0});
        check(2, result.equals(List.of("c", "a", "b")),
                "a 3-cycle: a -> 1, b -> 2, c -> 0 | Expected: [c, a, b], Got: " + result);

        check(3, applyPermutation(List.of(), new int[0]).isEmpty(), "empty");
        check(4, applyPermutation(List.of(5, 6, 7), new int[]{0, 1, 2}).equals(List.of(5, 6, 7)), "identity permutation");

        List<String> letters = List.of("w", "x", "y", "z");
        int[] permutation = {3, 0, 2, 1};
        boolean ok = applyPermutation(applyPermutation(letters, permutation), invertPermutation(permutation)).equals(letters);
        check(5, ok, "the inverse permutation restores the original");

        List<String> source = new ArrayList<>(List.of("a", "b", "c"));
        applyPermutation(source, new int[]{2, 1, 0});
        check(6, source.equals(List.of("a", "b", "c")), "input is not modified");

        int[][] badItems = {{1, 2, 3}, {1, 2, 3}, {1, 2}};
        int[][] badPermutations = {{0, 0, 1}, {0, 1}, {1, 2}};
        for (int c = 0; c < badItems.length; c++) {
            int number = 7 + c;
            List<Integer> items = new ArrayList<>();
            for (int value : badItems[c]) {
                items.add(value);
            }
            String bad = Arrays.toString(badPermutations[c]);
            try {
                applyPermutation(items, badPermutations[c]);
                check(number, false, "invalid permutation " + bad + " | Expected: IllegalArgumentException");
            } catch (IllegalArgumentException e) {
                check(number, true, "invalid permutation " + bad + " raises IllegalArgumentException");
            }
        }

        Random rng = new Random(32);
        int bad = 0;
        String firstBad = "[]";
        for (int round = 0; round < 200; round++) {
            int n = rng.nextInt(10);
            List<Integer> items = new ArrayList<>();
            List<Integer> order = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                items.add(rng.nextInt(100));
                order.add(i);
            }
            Collections.shuffle(order, rng);
            int[] p = new int[n];
            for (int i = 0; i < n; i++) {
                p[i] = order.get(i);
            }
            List<Integer> placed = applyPermutation(items, p);
            boolean good = true;
            for (int i = 0; i < n; i++) {
                if (!placed.get(p[i]).equals(items.get(i))) {
                    good = false;
                }
            }
            if (!good) {
                if (bad == 0) {
                    firstBad = items + " with " + Arrays.toString(p);
                }
                bad++;
            }
        }
        check(10, bad == 0, "200 seeded random permutations place every element where P says | Bad: " + (bad == 0 ? "[]" : firstBad));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
