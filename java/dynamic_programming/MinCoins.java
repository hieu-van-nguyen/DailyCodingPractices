/*
 * This problem was asked by Google.
 *
 * Find the minimum number of coins required to make n cents.
 *
 * You can use standard American denominations, that is, 1c, 5c, 10c, and
 * 25c.
 *
 * For example, given n = 16, return 3 since we can make it with a 10c, a
 * 5c, and a 1c.
 */

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class MinCoins {

    private MinCoins() {
    }

    /** Standard American denominations: 1c, 5c, 10c and 25c. */
    public static final int[] US_COINS = {1, 5, 10, 25};

    /** Convenience overload using the standard US denominations. */
    public static Integer minCoins(int n) {
        return minCoins(n, US_COINS);
    }

    /**
     * Classic coin-change DP: best[a] is the fewest coins summing to a, and best[a] = 1 + min(best[a - c]) over
     * coins c <= a. Works for any coin system. (For the standard US denominations a greedy "largest coin first"
     * is also optimal, but greedy fails for other systems, e.g. coins {1, 3, 4} and n = 6; the DP does not.)
     *
     * <p>Returns null if n cannot be made (impossible only for coin sets without a 1c coin). A negative n throws
     * {@link IllegalArgumentException}. Coins that are not positive are ignored.
     *
     * <p>Time Complexity: O(n * len(coins))
     * <p>Space Complexity: O(n)
     */
    public static Integer minCoins(int n, int[] coins) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }

        final int unreachable = Integer.MAX_VALUE;
        int[] best = new int[n + 1];
        for (int amount = 1; amount <= n; amount++) {
            best[amount] = unreachable;
            for (int coin : coins) {
                if (coin > 0 && coin <= amount && best[amount - coin] != unreachable
                        && best[amount - coin] + 1 < best[amount]) {
                    best[amount] = best[amount - coin] + 1;
                }
            }
        }
        return best[n] == unreachable ? null : best[n];
    }

    /** Greedy, valid only for the US denominations; used as a cross-check. */
    public static int minCoinsGreedyUs(int n) {
        int count = 0;
        for (int i = US_COINS.length - 1; i >= 0; i--) {
            count += n / US_COINS[i];
            n %= US_COINS[i];
        }
        return count;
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
        int[][] testCases = {
            {16, 3},
            {0, 0},
            {1, 1},
            {4, 4},
            {25, 1},
            {30, 2},
            {99, 9},       // 3 quarters + 2 dimes + 4 pennies
            {41, 4},       // 25 + 10 + 5 + 1
        };

        int testNumber = 0;
        for (int[] testCase : testCases) {
            testNumber++;
            Integer result = minCoins(testCase[0]);
            check(testNumber, result != null && result == testCase[1], "minCoins(" + testCase[0] + ") | Expected: "
                    + testCase[1] + ", Got: " + result);
        }

        // A system where greedy is wrong: 6 = 3 + 3 (2 coins), greedy gives 4 + 1 + 1 (3).
        testNumber++;
        Integer result = minCoins(6, new int[]{1, 3, 4});
        check(testNumber, result != null && result == 2, "coins (1, 3, 4), n=6 where greedy fails | Expected: 2, Got: " + result);

        testNumber++;
        result = minCoins(7, new int[]{2, 4});
        check(testNumber, result == null, "unreachable amount | Expected: null, Got: " + result);

        testNumber++;
        Random rng = new Random(5);
        List<Integer> mismatches = new ArrayList<>();
        for (int round = 0; round < 200; round++) {
            int n = rng.nextInt(501);
            Integer dp = minCoins(n);
            if (dp == null || dp != minCoinsGreedyUs(n)) {
                mismatches.add(n);
            }
        }
        check(testNumber, mismatches.isEmpty(), "DP matches greedy on 200 seeded random US amounts | Mismatches: "
                + mismatches.subList(0, Math.min(5, mismatches.size())));

        testNumber++;
        try {
            minCoins(-1);
            check(testNumber, false, "n=-1 | Expected: IllegalArgumentException, Got: no exception");
        } catch (IllegalArgumentException e) {
            check(testNumber, true, "n=-1 raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
