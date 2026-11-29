/*
 * This problem was asked by Facebook.
 *
 * Given an array of numbers representing the stock prices of a company in
 * chronological order and an integer k, return the maximum profit you can
 * make from k buys and sells. You must buy the stock before you can sell
 * it, and you must sell the stock before you can buy it again.
 *
 * For example, given k = 2 and the array [5, 2, 4, 0, 1], you should
 * return 3
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

public final class MaxProfitKTransactions {

    private MaxProfitKTransactions() {
    }

    private static final long NEG_INF = Long.MIN_VALUE / 2;

    /**
     * "At most k" transactions (fewer is allowed when extra trades would only lose money). Track, for each
     * transaction count t, the best cash balance while holding the t-th purchase ({@code buy[t]}) and the best
     * balance after completing t sales ({@code sell[t]}), updating both on every price in order.
     *
     * <p>Shortcut: with k >= n / 2 (integer division) the limit can't bind (a profitable trade needs at least two
     * days), so the answer is simply the sum of every day-over-day price increase. Balances are kept in longs.
     *
     * <p>Time Complexity: O(n * k), or O(n) when k >= n / 2
     * <p>Space Complexity: O(k)
     */
    public static long maxProfit(int k, int[] prices) {
        int n = prices.length;
        if (k <= 0 || n < 2) {
            return 0;
        }

        if (k >= n / 2) {
            long total = 0;
            for (int i = 1; i < n; i++) {
                total += Math.max(0, (long) prices[i] - prices[i - 1]);
            }
            return total;
        }

        long[] buy = new long[k + 1];
        Arrays.fill(buy, NEG_INF);
        long[] sell = new long[k + 1];
        for (int price : prices) {
            for (int t = 1; t <= k; t++) {
                buy[t] = Math.max(buy[t], sell[t - 1] - price);
                sell[t] = Math.max(sell[t], buy[t] + price);
            }
        }
        return sell[k];
    }

    /** Independent exhaustive search, used only to cross-check small inputs. */
    static long bruteForce(int k, int[] prices) {
        return bestFrom(prices, 0, false, k);
    }

    private static long bestFrom(int[] prices, int day, boolean holding, int left) {
        if (day == prices.length) {
            return 0;
        }
        long result = bestFrom(prices, day + 1, holding, left);                                    // do nothing today
        if (holding) {
            result = Math.max(result, prices[day] + bestFrom(prices, day + 1, false, left));       // sell
        } else if (left > 0) {
            result = Math.max(result, -prices[day] + bestFrom(prices, day + 1, true, left - 1));   // buy
        }
        return result;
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
        int[] ks = {2, 1, 0, 3, 100, 2, 2, 2, 3, 2};
        int[][] pricesList = {
            {5, 2, 4, 0, 1},
            {5, 2, 4, 0, 1},
            {1, 2, 3},
            {},
            {5, 2, 4, 0, 1},         // k far above what's useful
            {1, 2, 3, 4, 5},         // one long climb beats splitting it
            {5, 4, 3, 2, 1},         // always falling -> never trade
            {3, 2, 6, 5, 0, 3},
            {1, 5, 2, 8, 3, 9},      // k >= n / 2: sum of every uptick
            {1, 5, 2, 8, 3, 9},      // k binds: 1 -> 8 and 3 -> 9
        };
        long[] expecteds = {3, 2, 0, 0, 3, 4, 0, 7, 16, 13};

        int testNumber = 0;
        for (int i = 0; i < ks.length; i++) {
            testNumber++;
            long result = maxProfit(ks[i], pricesList[i]);
            check(testNumber, result == expecteds[i], "k=" + ks[i] + ", prices=" + Arrays.toString(pricesList[i])
                    + " | Expected: " + expecteds[i] + ", Got: " + result);
        }

        // Cross-check against the exhaustive search on seeded random inputs.
        testNumber++;
        Random rng = new Random(2024);
        List<String> mismatches = new ArrayList<>();
        for (int round = 0; round < 300; round++) {
            int[] prices = new int[rng.nextInt(9)];
            for (int i = 0; i < prices.length; i++) {
                prices[i] = rng.nextInt(10);
            }
            int k = rng.nextInt(5);
            if (maxProfit(k, prices) != bruteForce(k, prices)) {
                mismatches.add("k=" + k + " " + Arrays.toString(prices));
            }
        }
        check(testNumber, mismatches.isEmpty(), "300 seeded random cases match exhaustive search | Mismatches: "
                + mismatches.subList(0, Math.min(3, mismatches.size())));

        testNumber++;
        check(testNumber, maxProfit(1, new int[]{Integer.MIN_VALUE, Integer.MAX_VALUE, 0, 0}) == 0xFFFFFFFFL
                && maxProfit(5, new int[]{0, Integer.MAX_VALUE, 0, Integer.MAX_VALUE}) == 2L * Integer.MAX_VALUE,
                "profits beyond the int range are computed in longs");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
