/*
 * This problem was asked by Square.
 *
 * In front of you is a row of N coins, with values v1, v1, ..., vn.
 *
 * You are asked to play the following game. You and an opponent take turns
 * choosing either the first or last coin from the row, removing it from the
 * row, and receiving the value of the coin.
 *
 * Write a program that returns the maximum amount of money you can win with
 * certainty, if you move first, assuming your opponent plays optimally
 */

import java.util.Arrays;
import java.util.Random;

public final class CoinGameFirstPlayer {

    private CoinGameFirstPlayer() {
    }

    /**
     * Work with the score *difference* (mover minus opponent). Let diff[i][j] be the best difference the player to
     * move can force on the coins i..j. Taking the left coin gains coins[i] and leaves the opponent the best
     * diff[i+1][j] on the rest, so the net is coins[i] - diff[i+1][j]; likewise for the right end:
     *
     * <pre>
     * diff[i][j] = max(coins[i] - diff[i+1][j], coins[j] - diff[i][j-1])
     * </pre>
     *
     * With total T and optimal difference D, the first player's amount is (T + D) / 2. Only one diagonal band of
     * the table is live at a time, so a single 1-D array is enough, filled by growing window length.
     *
     * <p>Returns 0 for an empty row. Coin values are non-negative longs (the sum and the differences are
     * assumed to fit in a long).
     *
     * <p>Time Complexity: O(n^2)
     * <p>Space Complexity: O(n)
     */
    public static long maxGuaranteedAmount(long[] coins) {
        int n = coins.length;
        if (n == 0) {
            return 0;
        }

        long[] diff = coins.clone();                       // windows of length 1: take the only coin
        for (int length = 2; length <= n; length++) {
            long[] next = new long[n - length + 1];
            for (int i = 0; i < next.length; i++) {
                next[i] = Math.max(coins[i] - diff[i + 1], coins[i + length - 1] - diff[i]);
            }
            diff = next;
        }
        long total = 0;
        for (long c : coins) {
            total += c;
        }
        return Math.floorDiv(total + diff[0], 2);
    }

    /** Independent oracle: plain recursive minimax over the actual game, tracking real scores. */
    public static long maxGuaranteedAmountMinimax(long[] coins) {
        return best(coins, 0, coins.length - 1);
    }

    private static long best(long[] coins, int i, int j) {
        if (i > j) {
            return 0;
        }
        long total = 0;
        for (int k = i; k <= j; k++) {
            total += coins[k];
        }
        // What the mover keeps = this window's total minus what the opponent then gets.
        return Math.max(total - best(coins, i + 1, j), total - best(coins, i, j - 1));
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
        long[][] inputs = {
            {1, 2, 3},                  // take 3, opponent takes 2, take 1
            {1, 2, 3, 4},               // take 4; the opponent's best answer leaves 6 for me
            {5},
            {},
            {2, 2, 2, 2},
            {4, 4},
            {8, 15, 3, 7},              // take 7, the opponent is forced into 8 or 3 and I take 15
            {1, 100, 1},                // either end gives the opponent the 100, then I take the last 1
            {3, 9, 1, 2},               // take 2: the opponent takes 3 or 1 and I take the 9
        };
        long[] expecteds = {4, 6, 5, 0, 4, 4, 22, 2, 11};

        int testNumber = 0;
        for (int i = 0; i < inputs.length; i++) {
            testNumber++;
            long result = maxGuaranteedAmount(inputs[i]);
            check(testNumber, result == expecteds[i],
                    "coins=" + Arrays.toString(inputs[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        testNumber++;
        Random rng = new Random(40);
        int bad = 0;
        for (int round = 0; round < 400; round++) {
            long[] coins = new long[rng.nextInt(11)];
            for (int i = 0; i < coins.length; i++) {
                coins[i] = rng.nextInt(21);
            }
            if (maxGuaranteedAmount(coins) != maxGuaranteedAmountMinimax(coins)) {
                bad++;
            }
        }
        check(testNumber, bad == 0, "400 seeded random rows match the recursive minimax | Bad: " + bad);

        testNumber++;
        long[] coins = {1, 2, 3, 4, 5, 6};
        long mine = maxGuaranteedAmount(coins);
        long sum = Arrays.stream(coins).sum();
        check(testNumber, mine >= sum - mine, "the first player never ends up behind | Got: " + mine + " of " + sum);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
