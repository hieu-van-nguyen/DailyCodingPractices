"""
This problem was asked by Square.

In front of you is a row of N coins, with values v1, v1, ..., vn.

You are asked to play the following game. You and an opponent take turns
choosing either the first or last coin from the row, removing it from the
row, and receiving the value of the coin.

Write a program that returns the maximum amount of money you can win with
certainty, if you move first, assuming your opponent plays optimally
"""


def max_guaranteed_amount(coins):
    """
    Work with the score *difference* (mover minus opponent). Let
    diff[i][j] be the best difference the player to move can force on the
    coins i..j. Taking the left coin gains coins[i] and leaves the
    opponent the best diff[i+1][j] on the rest, so the net is
    coins[i] - diff[i+1][j]; likewise for the right end:

        diff[i][j] = max(coins[i] - diff[i+1][j], coins[j] - diff[i][j-1])

    With total T and optimal difference D, the first player's amount is
    (T + D) / 2. Only one diagonal band of the table is live at a time,
    so a single 1-D array is enough, filled by growing window length.

    Returns 0 for an empty row. Coin values may be any non-negative
    numbers (an exact integer result needs integer coins).

    Time Complexity: O(n^2)
    Space Complexity: O(n)
    """
    n = len(coins)
    if n == 0:
        return 0

    diff = list(coins)                       # windows of length 1: take the only coin
    for length in range(2, n + 1):
        diff = [max(coins[i] - diff[i + 1], coins[i + length - 1] - diff[i])
                for i in range(n - length + 1)]
    return (sum(coins) + diff[0]) // 2


def max_guaranteed_amount_minimax(coins):
    """Independent oracle: plain recursive minimax over the actual game, tracking real scores."""
    def best(i, j):
        if i > j:
            return 0
        total = sum(coins[i:j + 1])
        # What the mover keeps = this window's total minus what the opponent then gets.
        return max(total - best(i + 1, j), total - best(i, j - 1))
    return best(0, len(coins) - 1)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([1, 2, 3], 4),               # take 3, opponent takes 2, take 1
        ([1, 2, 3, 4], 6),            # take 4; the opponent's best answer leaves 6 for me
        ([5], 5),
        ([], 0),
        ([2, 2, 2, 2], 4),
        ([4, 4], 4),
        ([8, 15, 3, 7], 22),          # take 7, the opponent is forced into 8 or 3 and I take 15
        ([1, 100, 1], 2),             # either end gives the opponent the 100, then I take the last 1
        ([3, 9, 1, 2], 11),           # take 2: the opponent takes 3 or 1 and I take the 9
    ]

    test_number = 0
    for coins, expected in test_cases:
        test_number += 1
        result = max_guaranteed_amount(coins)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | coins={coins} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(40)
    bad = []
    for _ in range(400):
        coins = [rng.randint(0, 20) for _ in range(rng.randint(0, 10))]
        if max_guaranteed_amount(coins) != max_guaranteed_amount_minimax(coins):
            bad.append(coins)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 400 seeded random rows match the recursive minimax | Bad: {bad[:2]}")

    test_number += 1
    coins = [1, 2, 3, 4, 5, 6]
    mine = max_guaranteed_amount(coins)
    print(f"Test {test_number}: {'PASS' if mine >= sum(coins) - mine else 'FAIL'} | the first player never ends up behind | Got: {mine} of {sum(coins)}")


if __name__ == "__main__":
    run_tests()
