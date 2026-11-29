"""
This problem was asked by Google.

Find the minimum number of coins required to make n cents.

You can use standard American denominations, that is, 1c, 5c, 10c, and
25c.

For example, given n = 16, return 3 since we can make it with a 10c, a
5c, and a 1c.
"""

import random

US_COINS = (1, 5, 10, 25)


def min_coins(n, coins=US_COINS):
    """
    Classic coin-change DP: best[a] is the fewest coins summing to a, and
    best[a] = 1 + min(best[a - c]) over coins c <= a. Works for any coin
    system. (For the standard US denominations a greedy "largest coin
    first" is also optimal, but greedy fails for other systems, e.g.
    coins {1, 3, 4} and n = 6; the DP does not.)

    Returns None if n cannot be made (impossible only for coin sets
    without a 1c coin).

    Time Complexity: O(n * len(coins))
    Space Complexity: O(n)
    """
    if n < 0:
        raise ValueError("n must be non-negative")

    infinity = float('inf')
    best = [0] + [infinity] * n
    for amount in range(1, n + 1):
        for coin in coins:
            if coin <= amount and best[amount - coin] + 1 < best[amount]:
                best[amount] = best[amount - coin] + 1
    return None if best[n] == infinity else best[n]


def min_coins_greedy_us(n):
    """Greedy, valid only for the US denominations; used as a cross-check."""
    count = 0
    for coin in reversed(US_COINS):
        count += n // coin
        n %= coin
    return count


# --- Test Suite ---

def run_tests():
    test_cases = [
        (16, 3),
        (0, 0),
        (1, 1),
        (4, 4),
        (25, 1),
        (30, 2),
        (99, 9),       # 3 quarters + 2 dimes + 4 pennies
        (41, 4),       # 25 + 10 + 5 + 1
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = min_coins(n)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | min_coins({n}) | Expected: {expected}, Got: {result}")

    # A system where greedy is wrong: 6 = 3 + 3 (2 coins), greedy gives 4 + 1 + 1 (3).
    test_number += 1
    result = min_coins(6, coins=(1, 3, 4))
    print(f"Test {test_number}: {'PASS' if result == 2 else 'FAIL'} | coins (1, 3, 4), n=6 where greedy fails | Expected: 2, Got: {result}")

    test_number += 1
    result = min_coins(7, coins=(2, 4))
    print(f"Test {test_number}: {'PASS' if result is None else 'FAIL'} | unreachable amount | Expected: None, Got: {result}")

    test_number += 1
    rng = random.Random(5)
    mismatches = [n for n in (rng.randint(0, 500) for _ in range(200)) if min_coins(n) != min_coins_greedy_us(n)]
    print(f"Test {test_number}: {'PASS' if not mismatches else 'FAIL'} | DP matches greedy on 200 seeded random US amounts | Mismatches: {mismatches[:5]}")

    test_number += 1
    try:
        min_coins(-1)
        print(f"Test {test_number}: FAIL | n=-1 | Expected: ValueError, Got: no exception")
    except ValueError:
        print(f"Test {test_number}: PASS | n=-1 raises ValueError")


if __name__ == "__main__":
    run_tests()
