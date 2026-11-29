"""
This problem was asked by Facebook.

Given a array of numbers representing the stock prices of a company in
chronological order, write a function that calculates the maximum profit
you could have made from buying and selling that stock once. You must
buy before you can sell it.

For example, given [9, 11, 8, 5, 7, 10], you should return 5, since you
could buy the stock at 5 dollars and sell it at 10 dollars.
"""


def max_profit(prices):
    """
    Single pass tracking the lowest price seen so far; at each day, the
    best possible profit from selling today is today's price minus that
    running minimum. No future information is needed to know the best
    buy point up to any given day.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if not prices:
        return 0

    min_price_so_far = prices[0]
    best_profit = 0

    for price in prices[1:]:
        best_profit = max(best_profit, price - min_price_so_far)
        min_price_so_far = min(min_price_so_far, price)

    return best_profit


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([9, 11, 8, 5, 7, 10], 5),
        ([], 0),
        ([5], 0),
        ([7, 6, 5, 4, 3], 0),        # strictly decreasing, never profitable
        ([1, 2, 3, 4, 5], 4),        # strictly increasing, buy first sell last
        ([3, 3, 3], 0),               # no movement
    ]

    for i, (prices, expected) in enumerate(test_cases, 1):
        result = max_profit(prices)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {prices} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
