/*
 * This problem was asked by Facebook.
 *
 * Given a function that generates perfectly random numbers between 1 and k
 * (inclusive), where k is an input, write a function that shuffles a deck
 * of cards represented as an array using only swaps.
 *
 * It should run in O(N) time.
 *
 * Hint: Make sure each one of the 52! permutations of the deck is equally
 * likely.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.IntUnaryOperator;

public final class ShuffleDeck {

    private ShuffleDeck() {
    }

    /** Returns a perfectly random integer in [1, k], inclusive. */
    public static int randK(int k) {
        return ThreadLocalRandom.current().nextInt(k) + 1;
    }

    /** Shuffles the deck in place using the default {@link #randK(int)}; returns the same list. */
    public static <T> List<T> shuffle(List<T> deck) {
        return shuffle(deck, ShuffleDeck::randK);
    }

    /**
     * Fisher-Yates shuffle, in place. Walking from the last index down to 1, pick a uniformly random index in
     * [0, i] (via randKFn.applyAsInt(i + 1), which returns 1..i+1) and swap it into position i. Each of the n!
     * orderings is reached by exactly one sequence of choices, so every permutation is equally likely.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1) extra (shuffles in place)
     */
    public static <T> List<T> shuffle(List<T> deck, IntUnaryOperator randKFn) {
        int n = deck.size();
        for (int i = n - 1; i > 0; i--) {
            int j = randKFn.applyAsInt(i + 1) - 1;
            Collections.swap(deck, i, j);
        }
        return deck;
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
        // Deterministic trace on deck=[1,2,3,4]:
        //   i=3: randK(4) -> 4 -> j=3 -> swap(3,3) no-op -> [1,2,3,4]
        //   i=2: randK(3) -> 1 -> j=0 -> swap(2,0)        -> [3,2,1,4]
        //   i=1: randK(2) -> 2 -> j=1 -> swap(1,1) no-op  -> [3,2,1,4]
        int[] fixedSequence = {4, 1, 2};
        int[] position = {0};
        IntUnaryOperator fakeRandK = k -> fixedSequence[position[0]++];
        List<Integer> deck = new ArrayList<>(Arrays.asList(1, 2, 3, 4));
        List<Integer> result = shuffle(deck, fakeRandK);
        List<Integer> expected = Arrays.asList(3, 2, 1, 4);
        check(1, result.equals(expected), "Deterministic sequence | Expected: " + expected + ", Got: " + result);

        // Live-random path: only assert the hard invariant (it's still a permutation of the original deck).
        List<Integer> original = new ArrayList<>();
        for (int i = 1; i <= 52; i++) {
            original.add(i);
        }
        List<Integer> shuffled = shuffle(new ArrayList<>(original));
        List<Integer> sorted = new ArrayList<>(shuffled);
        Collections.sort(sorted);
        check(2, sorted.equals(original), "52-card shuffle is a permutation of the original deck");

        // Edge cases: empty and single-element decks are no-ops.
        List<Integer> emptyResult = shuffle(new ArrayList<>());
        check(3, emptyResult.isEmpty(), "Empty deck | Expected: [], Got: " + emptyResult);

        List<Integer> singleResult = shuffle(new ArrayList<>(Arrays.asList(7)));
        check(4, singleResult.equals(Arrays.asList(7)), "Single-card deck | Expected: [7], Got: " + singleResult);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
