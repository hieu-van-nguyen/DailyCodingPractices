"""
This problem was asked by Facebook.

Given an array of numbers representing the stock prices of a company in
chronological order and an integer k, return the maximum profit you can
make from k buys and sells. You must buy the stock before you can sell
it, and you must sell the stock before you can buy it again.

For example, given k = 2 and the array [5, 2, 4, 0, 1], you should
return 3
"""

import random


def max_profit(k, prices):
    """
    "At most k" transactions (fewer is allowed when extra trades would
    only lose money). Track, for each transaction count t, the best cash
    balance while holding the t-th purchase (`buy[t]`) and the best
    balance after completing t sales (`sell[t]`), updating both on every
    price in order.

    Shortcut: with k >= n // 2 the limit can't bind (a profitable trade
    needs at least two days), so the answer is simply the sum of every
    day-over-day price increase.

    Time Complexity: O(n * k), or O(n) when k >= n // 2
    Space Complexity: O(k)
    """
    n = len(prices)
    if k <= 0 or n < 2:
        return 0

    if k >= n // 2:
        return sum(max(0, prices[i] - prices[i - 1]) for i in range(1, n))

    buy = [float('-inf')] * (k + 1)
    sell = [0] * (k + 1)
    for price in prices:
        for t in range(1, k + 1):
            buy[t] = max(buy[t], sell[t - 1] - price)
            sell[t] = max(sell[t], buy[t] + price)
    return sell[k]


def _brute_force(k, prices):
    """Independent exhaustive search, used only to cross-check small inputs."""
    def best(day, holding, left):
        if day == len(prices):
            return 0
        result = best(day + 1, holding, left)                            # do nothing today
        if holding:
            result = max(result, prices[day] + best(day + 1, False, left))   # sell
        elif left > 0:
            result = max(result, -prices[day] + best(day + 1, True, left - 1))  # buy
        return result
    return best(0, False, k)


# --- Test Suite ---

def run_tests():
    test_cases = [
        (2, [5, 2, 4, 0, 1], 3),
        (1, [5, 2, 4, 0, 1], 2),
        (0, [1, 2, 3], 0),
        (3, [], 0),
        (100, [5, 2, 4, 0, 1], 3),         # k far above what's useful
        (2, [1, 2, 3, 4, 5], 4),           # one long climb beats splitting it
        (2, [5, 4, 3, 2, 1], 0),           # always falling -> never trade
        (2, [3, 2, 6, 5, 0, 3], 7),
        (3, [1, 5, 2, 8, 3, 9], 16),       # k >= n // 2: sum of every uptick
        (2, [1, 5, 2, 8, 3, 9], 13),       # k binds: 1 -> 8 and 3 -> 9
    ]

    test_number = 0
    for k, prices, expected in test_cases:
        test_number += 1
        result = max_profit(k, prices)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | k={k}, prices={prices} | Expected: {expected}, Got: {result}")

    # Cross-check against the exhaustive search on seeded random inputs.
    test_number += 1
    rng = random.Random(2024)
    mismatches = []
    for _ in range(300):
        prices = [rng.randint(0, 9) for _ in range(rng.randint(0, 8))]
        k = rng.randint(0, 4)
        if max_profit(k, prices) != _brute_force(k, prices):
            mismatches.append((k, prices))
    status = "PASS" if not mismatches else "FAIL"
    print(f"Test {test_number}: {status} | 300 seeded random cases match exhaustive search | Mismatches: {mismatches[:3]}")


if __name__ == "__main__":
    run_tests()
