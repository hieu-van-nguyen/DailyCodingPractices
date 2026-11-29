/*
 * This problem was asked by Google.
 *
 * On our special chessboard, two bishops attack each other if they share
 * the same diagonal. This includes bishops that have another bishop
 * located between them, i.e. bishops can attack through pieces.
 *
 * You are given N bishops, represented as (row, column) tuples on a M by
 * M chessboard. Write a function to count the number of pairs of bishops
 * that attack each other. The ordering of the pair doesn't matter: (1, 2)
 * is considered the same as (2, 1).
 *
 * For example, given M = 5 and the list of bishops:
 *
 * (0, 0)
 * (1, 2)
 * (2, 2)
 * (4, 0)
 *
 * The board would look like this:
 *
 * [b 0 0 0 0]
 * [0 0 b 0 0]
 * [0 0 b 0 0]
 * [0 0 0 0 0]
 * [b 0 0 0 0]
 *
 * You should return 2, since bishops 1 and 3 attack each other, as well as
 * bishops 3 and 4.
 */

import java.util.HashMap;
import java.util.Map;

public final class BishopAttackPairs {

    private BishopAttackPairs() {
    }

    /**
     * Counts the pairs of bishops that share a diagonal. Each bishop is a {row, col} array.
     *
     * <p>Every square on one diagonal (top-left to bottom-right direction) shares the same value of
     * (row - col); every square on the other diagonal direction shares the same value of (row + col).
     * Group bishops by each of those two keys; any two bishops sharing a group attack each other. Within a
     * group of size k, the number of pairs is k choose 2 = k * (k - 1) / 2.
     *
     * <p>Time Complexity: O(n), where n is the number of bishops
     * <p>Space Complexity: O(n), for the diagonal group counts
     */
    public static long countAttackingPairs(int[][] bishops) {
        Map<Integer, Integer> diag1Counts = new HashMap<>();   // row - col
        Map<Integer, Integer> diag2Counts = new HashMap<>();   // row + col

        for (int[] bishop : bishops) {
            diag1Counts.merge(bishop[0] - bishop[1], 1, Integer::sum);
            diag2Counts.merge(bishop[0] + bishop[1], 1, Integer::sum);
        }

        long total = 0;
        for (int count : diag1Counts.values()) {
            total += pairs(count);
        }
        for (int count : diag2Counts.values()) {
            total += pairs(count);
        }
        return total;
    }

    private static long pairs(long count) {
        return count * (count - 1) / 2;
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
        int[][] bishops = {{0, 0}, {1, 2}, {2, 2}, {4, 0}};
        long result1 = countAttackingPairs(bishops);
        check(1, result1 == 2, "Prompt example | Expected: 2, Got: " + result1);

        int[][] noPairs = {{0, 0}, {0, 3}, {3, 1}};
        long result2 = countAttackingPairs(noPairs);
        check(2, result2 == 0, "No shared diagonals | Expected: 0, Got: " + result2);

        int[][] sameDiag = {{0, 0}, {1, 1}, {2, 2}, {3, 3}};
        long result3 = countAttackingPairs(sameDiag);
        check(3, result3 == 6, "4 bishops on one diagonal | Expected: 6, Got: " + result3);

        check(4, countAttackingPairs(new int[][]{{0, 0}}) == 0, "Single bishop | Expected: 0");
        check(5, countAttackingPairs(new int[0][]) == 0, "No bishops | Expected: 0");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
