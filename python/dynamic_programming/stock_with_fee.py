"""
This problem was asked by Affirm.

Given a array of numbers representing the stock prices of a company in
chronological order, write a function that calculates the maximum profit
you could have made from buying and selling that stock. You're also given
a number fee that represents a transaction fee for each buy and sell
transaction.

You must buy before you can sell the stock, but you can make as many
transactions as you like.

For example, given [1, 3, 2, 8, 4, 10] and fee = 2, you should return 9,
since you could buy the stock at 1 dollar, and sell at 8 dollars, and
then buy it at 4 dollars and sell it at 10 dollars. Since we did two
transactions, there is a 4 dollar fee, so we have 7 + 6 = 13 profit minus
4 dollars of fees.
"""


def max_profit_with_fee(prices, fee):
    """
    Two-state DP, one pass. `cash` is the best profit while holding no
    stock, `held` the best profit while holding one (price already paid).
    The fee is charged once per buy-sell round trip (as the prompt's
    example does: two transactions, a $4 fee), here at the moment of sale:

        cash = max(cash, held + price - fee)    # sell today, or stay out
        held = max(held, cash - price)          # buy today, or keep holding

    `held` starts at -infinity because nothing is owned before day 0.
    The answer is `cash` after the last day; because doing nothing is
    allowed, it is never negative.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    cash, held = 0, float("-inf")
    for price in prices:
        cash = max(cash, held + price - fee)
        held = max(held, cash - price)
    return cash


def max_profit_with_fee_brute_force(prices, fee):
    """Independent oracle: try every do-nothing / buy / sell choice per day (n small)."""
    best = 0

    def explore(day, holding, profit):
        nonlocal best
        if day == len(prices):
            if not holding:
                best = max(best, profit)
            return
        explore(day + 1, holding, profit)                              # do nothing
        if holding:
            explore(day + 1, False, profit + prices[day] - fee)        # sell, pay the fee
        else:
            explore(day + 1, True, profit - prices[day])               # buy

    explore(0, False, 0)
    return best


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([1, 3, 2, 8, 4, 10], 2, 9),
        ([], 2, 0),
        ([5], 1, 0),
        ([5, 4, 3, 2, 1], 0, 0),            # prices only fall: never trade
        ([1, 2, 3, 4, 5], 1, 3),            # one long hold: 5 - 1 - 1
        ([1, 3, 7, 5, 10, 3], 3, 6),        # buy 1 sell 7, buy 5 sell 10: 6 + 5 - 3 - 3 + ... see oracle
        ([1, 5], 10, 0),                    # the fee exceeds the gain
        ([1, 4, 1, 4], 1, 4),               # two trips of 3, fee 1 each
        ([2, 2, 2], 0, 0),
    ]

    test_number = 0
    for prices, fee, expected in test_cases:
        test_number += 1
        result = max_profit_with_fee(prices, fee)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | prices={prices}, fee={fee} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(13)
    bad = []
    for _ in range(300):
        prices = [rng.randint(1, 12) for _ in range(rng.randint(0, 8))]
        fee = rng.randint(0, 4)
        if max_profit_with_fee(prices, fee) != max_profit_with_fee_brute_force(prices, fee):
            bad.append((prices, fee))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 300 seeded random cases match the exhaustive search | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
