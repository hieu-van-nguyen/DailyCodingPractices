"""
This problem was asked by WeWork.

You are given an array of integers representing coin denominations and a total amount of money. 

Write a function to compute the fewest number of coins needed to make up that amount. If it is not possible to make that amount, return null.

For example, given an array of [1, 5, 10] and an amount 56, return 7 since we can use 5 dimes, 1 nickel, and 1 penny.

Given an array of [5, 8] and an amount 15, return 3 since we can use 5 5-cent coins
"""


def fewest_coins(coins, amount):
    """
    Classic unbounded-coin DP. best[a] is the fewest coins that sum to a:
    best[0] = 0 and best[a] = 1 + min(best[a - c]) over coins c <= a with
    best[a - c] defined. Amounts that no combination reaches stay None. A
    greedy "largest coin first" is NOT enough in general (coins [1, 3, 4]
    and amount 6 needs 3 + 3, not 4 + 1 + 1), so the table is used.
    Returns None when the amount cannot be made (for [5, 8] and 12, say).

    coins must be positive integers (duplicates are harmless); the amount a
    non-negative integer, otherwise ValueError. Amount 0 needs 0 coins.

    Time Complexity: O(amount * number of coins)
    Space Complexity: O(amount)
    """
    if isinstance(amount, bool) or not isinstance(amount, int) or amount < 0:
        raise ValueError("amount must be a non-negative integer")
    denominations = sorted(set(coins))
    if any(isinstance(c, bool) or not isinstance(c, int) or c <= 0 for c in denominations):
        raise ValueError("coin denominations must be positive integers")
    best = [None] * (amount + 1)
    best[0] = 0
    for target in range(1, amount + 1):
        for coin in denominations:
            if coin > target:
                break
            previous = best[target - coin]
            if previous is not None and (best[target] is None or previous + 1 < best[target]):
                best[target] = previous + 1
    return best[amount]


def fewest_coins_by_bfs(coins, amount):
    """Independent oracle: breadth-first search over running totals; the first time the amount is reached is the fewest coins."""
    from collections import deque
    seen = {0}
    queue = deque([(0, 0)])
    while queue:
        total, used = queue.popleft()
        if total == amount:
            return used
        for coin in coins:
            if total + coin <= amount and total + coin not in seen:
                seen.add(total + coin)
                queue.append((total + coin, used + 1))
    return None


# --- Test Suite ---

def run_tests():
    import random

    result = fewest_coins([1, 5, 10], 56)
    print(f"Test 1: {'PASS' if result == 7 else 'FAIL'} | prompt example 1: 56 with [1, 5, 10] | Expected: 7, Got: {result}")

    result = fewest_coins([5, 8], 15)
    print(f"Test 2: {'PASS' if result == 3 else 'FAIL'} | prompt example 2: 15 with [5, 8] | Expected: 3, Got: {result}")

    test_cases = [
        ([1, 5, 10], 0, 0), ([5, 8], 12, None), ([5, 8], 16, 2), ([2], 3, None), ([2], 4, 2), ([1], 7, 7),
        ([1, 3, 4], 6, 2), ([3, 4, 1], 6, 2), ([186, 419, 83, 408], 6249, 20), ([5, 8], 1, None), ([7, 7, 7], 21, 3), ([], 0, 0), ([], 5, None),
    ]
    test_number = 2
    for coins, amount, expected in test_cases:
        test_number += 1
        result = fewest_coins(coins, amount)
        print(f"Test {test_number}: {'PASS' if result == expected == fewest_coins_by_bfs(coins, amount) else 'FAIL'} | coins {coins}, amount {amount} | Expected: {expected}, Got: {result}")

    test_number += 1
    errors = []
    for coins, amount in (([1, 2], -1), ([0, 1], 3), ([-2, 1], 3), ([1.5], 3), ([1, 2], 2.5), ([1, 2], "3"), ([True], 1)):
        try:
            fewest_coins(coins, amount)
            errors.append((coins, amount))
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | negative amounts, non-positive coins and non-integers raise ValueError | Accepted: {errors}")

    test_number += 1
    rng = random.Random(188)
    bad, impossible = [], 0
    for _ in range(1500):
        coins = [rng.randint(1, 12) for _ in range(rng.randint(0, 4))]
        amount = rng.randint(0, 60)
        result = fewest_coins(coins, amount)
        impossible += result is None
        if result != fewest_coins_by_bfs(coins, amount):
            bad.append((coins, amount))
    print(f"Test {test_number}: {'PASS' if not bad and impossible > 100 else 'FAIL'} | 1500 seeded random cases ({impossible} impossible) match breadth-first search | Bad: {bad[:2]}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if fewest_coins([1, 5, 10, 25, 50, 100], 100_000) == 1000 and fewest_coins([2, 4], 99_999) is None else 'FAIL'} | amounts of 100000 run in O(amount * coins)")


if __name__ == "__main__":
    run_tests()
