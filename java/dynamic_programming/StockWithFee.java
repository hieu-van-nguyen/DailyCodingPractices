/*
 * This problem was asked by Affirm.
 *
 * Given a array of numbers representing the stock prices of a company in
 * chronological order, write a function that calculates the maximum profit
 * you could have made from buying and selling that stock. You're also given
 * a number fee that represents a transaction fee for each buy and sell
 * transaction.
 *
 * You must buy before you can sell the stock, but you can make as many
 * transactions as you like.
 *
 * For example, given [1, 3, 2, 8, 4, 10] and fee = 2, you should return 9,
 * since you could buy the stock at 1 dollar, and sell at 8 dollars, and
 * then buy it at 4 dollars and sell it at 10 dollars. Since we did two
 * transactions, there is a 4 dollar fee, so we have 7 + 6 = 13 profit minus
 * 4 dollars of fees.
 */

import java.util.Arrays;

public final class StockWithFee {

    private StockWithFee() {
    }

    /**
     * Two-state DP, one pass. {@code cash} is the best profit while holding no stock, {@code held} the best profit
     * while holding one (price already paid). The fee is charged once per buy-sell round trip (as the prompt's
     * example does: two transactions, a $4 fee), here at the moment of sale:
     * <pre>
     * cash = max(cash, held + price - fee)    // sell today, or stay out
     * held = max(held, cash - price)          // buy today, or keep holding
     * </pre>
     * {@code held} starts as "not available" (the Python uses -infinity) because nothing is owned before day 0;
     * a boolean flag plays that role so no sentinel value can overflow. The answer is {@code cash} after the last
     * day; because doing nothing is allowed, it is never negative. Arithmetic uses {@code Math.*Exact}, so values
     * beyond the long range throw {@link ArithmeticException} rather than silently wrapping.
     *
     * <p>Time Complexity: O(n)
     * <p>Space Complexity: O(1)
     */
    public static long maxProfitWithFee(long[] prices, long fee) {
        long cash = 0;
        long held = 0;
        boolean canHold = false;
        for (long price : prices) {
            if (canHold) {
                cash = Math.max(cash, Math.subtractExact(Math.addExact(held, price), fee));
            }
            long buy = Math.subtractExact(cash, price);
            if (!canHold || buy > held) {
                held = buy;
                canHold = true;
            }
        }
        return cash;
    }

    /** Independent oracle: try every do-nothing / buy / sell choice per day (n small). */
    public static long maxProfitWithFeeBruteForce(long[] prices, long fee) {
        long[] best = {0};
        explore(prices, fee, 0, false, 0, best);
        return best[0];
    }

    private static void explore(long[] prices, long fee, int day, boolean holding, long profit, long[] best) {
        if (day == prices.length) {
            if (!holding) {
                best[0] = Math.max(best[0], profit);
            }
            return;
        }
        explore(prices, fee, day + 1, holding, profit, best);                              // do nothing
        if (holding) {
            explore(prices, fee, day + 1, false, profit + prices[day] - fee, best);        // sell, pay the fee
        } else {
            explore(prices, fee, day + 1, true, profit - prices[day], best);               // buy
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
        long[][] pricesCases = {
            {1, 3, 2, 8, 4, 10},
            {},
            {5},
            {5, 4, 3, 2, 1},                // prices only fall: never trade
            {1, 2, 3, 4, 5},                // one long hold: 5 - 1 - 1
            {1, 3, 7, 5, 10, 3},            // buy 1 sell 7, buy 5 sell 10: 6 + 5 - 3 - 3 + ... see oracle
            {1, 5},                         // the fee exceeds the gain
            {1, 4, 1, 4},                   // two trips of 3, fee 1 each
            {2, 2, 2},
        };
        long[] fees = {2, 2, 1, 0, 1, 3, 10, 1, 0};
        long[] expecteds = {9, 0, 0, 0, 3, 6, 0, 4, 0};
        int number = 0;
        for (int i = 0; i < pricesCases.length; i++) {
            number++;
            long result = maxProfitWithFee(pricesCases[i], fees[i]);
            check(number, result == expecteds[i], "prices=" + Arrays.toString(pricesCases[i]) + ", fee=" + fees[i]
                    + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        number++;
        java.util.Random rng = new java.util.Random(13);
        int bad = 0;
        for (int round = 0; round < 300; round++) {
            long[] prices = new long[rng.nextInt(9)];
            for (int i = 0; i < prices.length; i++) {
                prices[i] = 1 + rng.nextInt(12);
            }
            long fee = rng.nextInt(5);
            if (maxProfitWithFee(prices, fee) != maxProfitWithFeeBruteForce(prices, fee)) {
                bad++;
            }
        }
        check(number, bad == 0, "300 seeded random cases match the exhaustive search | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
