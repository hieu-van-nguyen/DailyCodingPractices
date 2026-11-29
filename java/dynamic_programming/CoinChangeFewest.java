/*
 * This problem was asked by WeWork.
 *
 * You are given an array of integers representing coin denominations and a total amount of money.
 *
 * Write a function to compute the fewest number of coins needed to make up that amount. If it is not possible to make that amount, return null.
 *
 * For example, given an array of [1, 5, 10] and an amount 56, return 7 since we can use 5 dimes, 1 nickel, and 1 penny.
 *
 * Given an array of [5, 8] and an amount 15, return 3 since we can use 5 5-cent coins
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.Set;

public final class CoinChangeFewest {

    private CoinChangeFewest() {
    }

    /**
     * Classic unbounded-coin DP. best[a] is the fewest coins that sum to a: best[0] = 0 and
     * best[a] = 1 + min(best[a - c]) over coins c <= a with best[a - c] defined. Amounts that no combination
     * reaches stay unreachable (-1 internally). A greedy "largest coin first" is NOT enough in general (coins
     * [1, 3, 4] and amount 6 needs 3 + 3, not 4 + 1 + 1), so the table is used. Returns null when the amount
     * cannot be made (for [5, 8] and 12, say).
     *
     * <p>coins must be positive integers (duplicates are harmless); the amount a non-negative integer, otherwise
     * {@link IllegalArgumentException}. Amount 0 needs 0 coins. (Python's checks for floats, strings and booleans
     * are unexpressible in Java: the parameter types already rule them out.)
     *
     * <p>Time Complexity: O(amount * number of coins)
     * <p>Space Complexity: O(amount)
     */
    public static Integer fewestCoins(int[] coins, int amount) {
        if (amount < 0) {
            throw new IllegalArgumentException("amount must be a non-negative integer");
        }
        int[] denominations = Arrays.stream(coins).distinct().sorted().toArray();
        for (int c : denominations) {
            if (c <= 0) {
                throw new IllegalArgumentException("coin denominations must be positive integers");
            }
        }
        int[] best = new int[amount + 1];
        Arrays.fill(best, -1);
        best[0] = 0;
        for (int target = 1; target <= amount; target++) {
            for (int coin : denominations) {
                if (coin > target) {
                    break;
                }
                int previous = best[target - coin];
                if (previous != -1 && (best[target] == -1 || previous + 1 < best[target])) {
                    best[target] = previous + 1;
                }
            }
        }
        return best[amount] == -1 ? null : best[amount];
    }

    /** Independent oracle: breadth-first search over running totals; the first time the amount is reached is the fewest coins. */
    public static Integer fewestCoinsByBfs(int[] coins, int amount) {
        Set<Long> seen = new HashSet<>();
        seen.add(0L);
        ArrayDeque<long[]> queue = new ArrayDeque<>();
        queue.add(new long[]{0, 0});
        while (!queue.isEmpty()) {
            long[] state = queue.poll();
            long total = state[0];
            long used = state[1];
            if (total == amount) {
                return (int) used;
            }
            for (int coin : coins) {
                if (total + coin <= amount && !seen.contains(total + coin)) {
                    seen.add(total + coin);
                    queue.add(new long[]{total + coin, used + 1});
                }
            }
        }
        return null;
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
        Integer result = fewestCoins(new int[]{1, 5, 10}, 56);
        check(1, Objects.equals(result, 7), "prompt example 1: 56 with [1, 5, 10] | Expected: 7, Got: " + result);

        result = fewestCoins(new int[]{5, 8}, 15);
        check(2, Objects.equals(result, 3), "prompt example 2: 15 with [5, 8] | Expected: 3, Got: " + result);

        int[][] coinSets = {
            {1, 5, 10}, {5, 8}, {5, 8}, {2}, {2}, {1}, {1, 3, 4}, {3, 4, 1}, {186, 419, 83, 408}, {5, 8}, {7, 7, 7}, {}, {},
        };
        int[] amounts = {0, 12, 16, 3, 4, 7, 6, 6, 6249, 1, 21, 0, 5};
        Integer[] expecteds = {0, null, 2, null, 2, 7, 2, 2, 20, null, 3, 0, null};
        int testNumber = 2;
        for (int i = 0; i < coinSets.length; i++) {
            testNumber++;
            Integer got = fewestCoins(coinSets[i], amounts[i]);
            check(testNumber, Objects.equals(got, expecteds[i]) && Objects.equals(got, fewestCoinsByBfs(coinSets[i], amounts[i])),
                    "coins " + Arrays.toString(coinSets[i]) + ", amount " + amounts[i] + " | Expected: " + expecteds[i]
                            + ", Got: " + got);
        }

        testNumber++;
        // Python also feeds floats, strings and booleans here; those cannot be expressed with int parameters.
        Object[][] invalid = {{new int[]{1, 2}, -1}, {new int[]{0, 1}, 3}, {new int[]{-2, 1}, 3}};
        List<String> accepted = new ArrayList<>();
        for (Object[] input : invalid) {
            try {
                fewestCoins((int[]) input[0], (Integer) input[1]);
                accepted.add(Arrays.toString((int[]) input[0]) + "/" + input[1]);
            } catch (IllegalArgumentException e) {
                // expected
            }
        }
        check(testNumber, accepted.isEmpty(), "negative amounts and non-positive coins raise IllegalArgumentException | Accepted: " + accepted);

        testNumber++;
        Random rng = new Random(188);
        int bad = 0;
        int impossible = 0;
        for (int round = 0; round < 1500; round++) {
            int[] coins = new int[rng.nextInt(5)];
            for (int i = 0; i < coins.length; i++) {
                coins[i] = 1 + rng.nextInt(12);
            }
            int amount = rng.nextInt(61);
            Integer got = fewestCoins(coins, amount);
            if (got == null) {
                impossible++;
            }
            if (!Objects.equals(got, fewestCoinsByBfs(coins, amount))) {
                bad++;
            }
        }
        check(testNumber, bad == 0 && impossible > 100,
                "1500 seeded random cases (" + impossible + " impossible) match breadth-first search | Bad: " + bad);

        testNumber++;
        check(testNumber, Objects.equals(fewestCoins(new int[]{1, 5, 10, 25, 50, 100}, 100_000), 1000)
                        && fewestCoins(new int[]{2, 4}, 99_999) == null,
                "amounts of 100000 run in O(amount * coins)");

        testNumber++;
        // Java-only: a coin as large as Integer.MAX_VALUE must neither overflow nor be wrongly used.
        check(testNumber, fewestCoins(new int[]{Integer.MAX_VALUE}, 10) == null
                        && Objects.equals(fewestCoins(new int[]{Integer.MAX_VALUE, 3}, 9), 3)
                        && Objects.equals(fewestCoinsByBfs(new int[]{Integer.MAX_VALUE, 3}, 9), 3),
                "extreme coin values (Integer.MAX_VALUE) are handled without overflow");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
