"""
This problem was asked by Google.

You are writing an AI for a 2D map game. You are somewhere in a 2D grid, and there are coins strewn about over the map.

Given the position of all the coins and your current position, find the closest coin to you in terms of Manhattan distance. That is, you can move around up, down, left, and right, but not diagonally. If there are multiple possible closest coins, return any of them.

For example, given the following map, where you are x, coins are o, and empty spaces are . (top left is 0, 0):

---------------------
| . | . | x | . | o |
---------------------
| o | . | . | . | . |
---------------------
| o | . | . | . | o |
---------------------
| . | . | o | . | . |
---------------------
return (0, 4), since that coin is closest. This map would be represented in our question as:

Our position: (0, 2)
Coins: [(0, 4), (1, 0), (2, 0), (3, 2)]
"""


def closest_coin(position, coins):
    """
    One pass computing |row difference| + |column difference| to every coin
    and keeping the smallest. With no obstacles on the map the walking
    distance up, down, left and right equals the Manhattan distance, so
    nothing more is needed. Ties go to the coin that appears first in the
    list (the prompt allows any). Returns None when there are no coins.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    best, best_distance = None, None
    for coin in coins:
        distance = abs(coin[0] - position[0]) + abs(coin[1] - position[1])
        if best_distance is None or distance < best_distance:
            best, best_distance = coin, distance
    return best


def walking_distance(start, target, size):
    """Independent oracle: breadth-first search over a size x size open grid using only up/down/left/right steps."""
    from collections import deque
    seen = {start: 0}
    queue = deque([start])
    while queue:
        row, col = queue.popleft()
        if (row, col) == target:
            return seen[(row, col)]
        for step_row, step_col in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nxt = (row + step_row, col + step_col)
            if 0 <= nxt[0] < size and 0 <= nxt[1] < size and nxt not in seen:
                seen[nxt] = seen[(row, col)] + 1
                queue.append(nxt)
    return None


# --- Test Suite ---

def run_tests():
    import random

    result = closest_coin((0, 2), [(0, 4), (1, 0), (2, 0), (3, 2)])
    print(f"Test 1: {'PASS' if result == (0, 4) else 'FAIL'} | prompt example | Expected: (0, 4), Got: {result}")

    test_cases = [
        ((0, 0), [], None),
        ((0, 0), [(5, 5)], (5, 5)),
        ((2, 2), [(2, 2), (0, 0)], (2, 2)),                  # standing on a coin
        ((0, 0), [(3, 0), (0, 2), (1, 0)], (1, 0)),
        ((0, 0), [(0, 3), (3, 0)], (0, 3)),                  # tie: the first one listed
        ((5, 5), [(0, 5), (5, 0), (9, 9), (6, 6)], (6, 6)),
        ((0, 0), [(-1, -1), (4, 4)], (-1, -1)),              # negative coordinates are fine
    ]
    test_number = 1
    for position, coins, expected in test_cases:
        test_number += 1
        result = closest_coin(position, coins)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | from {position}, coins {coins} | Expected: {expected}, Got: {result}")

    test_number += 1
    rng = random.Random(182)
    bad = []
    for _ in range(500):
        size = rng.randint(2, 9)
        coins = list({(rng.randrange(size), rng.randrange(size)) for _ in range(rng.randint(1, 8))})
        position = (rng.randrange(size), rng.randrange(size))
        found = closest_coin(position, coins)
        best = min(walking_distance(position, c, size) for c in coins)
        if found not in coins or walking_distance(position, found, size) != best:
            bad.append((position, coins))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random maps: the coin returned is a coin at the true walking distance minimum (checked by breadth-first search) | Bad: {bad[:1]}")

    test_number += 1
    coins = [(i, -i) for i in range(1, 200_001)]
    print(f"Test {test_number}: {'PASS' if closest_coin((0, 0), coins) == (1, -1) else 'FAIL'} | 200000 coins in a single pass")


if __name__ == "__main__":
    run_tests()
