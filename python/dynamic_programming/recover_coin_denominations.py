"""
This problem was asked by Snapchat.

You are given an array of length N, where each element i represents the
number of ways we can produce i units of change. For example, [1, 0, 1, 1,
2] would indicate that there is only one way to make 0, 2, or 3 units, and
two ways of making 4 units.

Given such an array, determine the denominations that must be in use. In
the case above, for example, there must be coins with value 2, 3, and 4
"""


def ways_from_coins(coins, n):
    """
    The forward direction: ways[i] = number of combinations of the coins
    (each usable any number of times, order not mattering) that sum to i,
    for i = 0..n-1. Classic unbounded coin-change counting.
    """
    ways = [1] + [0] * (n - 1)
    for coin in coins:
        for amount in range(coin, n):
            ways[amount] += ways[amount - coin]
    return ways


def recover_denominations(ways):
    """
    Runs the coin-change DP in reverse. Keep `current`, the ways array
    produced by the coins found so far (starting with only 'one way to
    make 0'). Sweep amounts upwards; at amount i:
      - if current[i] == ways[i], no coin of value i is needed;
      - if current[i] < ways[i], the shortfall can only be explained by a
        coin worth exactly i (it adds one way to make i: the coin by
        itself), so i is a denomination: add it to `current` with the usual
        unbounded update;
      - if current[i] > ways[i], no set of coins fits: ValueError.
    Smaller coins are always settled before larger amounts are examined,
    so each decision is forced. At the end `current` must equal `ways`
    exactly (e.g. a shortfall of 2 at one amount is impossible: a single
    new coin only adds 1), otherwise ValueError.

    The denominations of a valid array are unique. For [1, 0, 1, 1, 2] the
    answer is [2, 3, 4]. ways[0] must be 1 (one way, using no coins), and
    the array must not be empty.

    Time Complexity: O(N * D), D = number of denominations found (at most N)
    Space Complexity: O(N)
    """
    n = len(ways)
    if n == 0 or ways[0] != 1:
        raise ValueError("ways[0] must be 1: there is exactly one way to make 0")
    if any(not isinstance(w, int) or w < 0 for w in ways):
        raise ValueError("counts must be non-negative integers")

    current = [1] + [0] * (n - 1)
    coins = []
    for amount in range(1, n):
        if current[amount] > ways[amount]:
            raise ValueError(f"no coin set gives {ways[amount]} ways to make {amount}")
        if current[amount] < ways[amount]:
            coins.append(amount)
            for total in range(amount, n):
                current[total] += current[total - amount]
    if current != list(ways):
        raise ValueError("the array is not the ways-to-make-change of any set of coins")
    return coins


def denominations_by_subsets(ways):
    """
    Independent oracle for small arrays: try every subset of the values
    1..N-1 as a coin set, compute its ways array going forward, and return
    the subsets that match (there is at most one).
    """
    from itertools import combinations
    n = len(ways)
    matches = []
    for size in range(0, n):
        for coins in combinations(range(1, n), size):
            if ways_from_coins(coins, n) == list(ways):
                matches.append(list(coins))
    return matches


# --- Test Suite ---

def run_tests():
    result = recover_denominations([1, 0, 1, 1, 2])
    print(f"Test 1: {'PASS' if result == [2, 3, 4] else 'FAIL'} | prompt example | Expected: [2, 3, 4], Got: {result}")
    print(f"Test 2: {'PASS' if ways_from_coins([2, 3, 4], 5) == [1, 0, 1, 1, 2] else 'FAIL'} | going forward from [2, 3, 4] gives the prompt's array back")

    test_cases = [
        ([1], []),
        ([1, 1], [1]),
        ([1, 1, 1, 1, 1], [1]),                      # only pennies: one way to make anything
        ([1, 1, 2, 2, 3, 3], [1, 2]),
        ([1, 0, 1, 0, 1, 0, 1], [2]),
        ([1, 1, 2, 3, 4, 5, 7, 8, 10, 12, 14], [1, 2, 3]),          # partitions into parts of size at most 3
    ]
    test_number = 2
    for ways, expected in test_cases:
        test_number += 1
        result = recover_denominations(ways)
        forward = ways_from_coins(result, len(ways))
        print(f"Test {test_number}: {'PASS' if result == expected and forward == ways else 'FAIL'} | ways={ways} | Expected: {expected}, Got: {result}")

    test_number += 1
    errors = []
    for bad in ([], [0], [2], [1, 2], [1, 0, 0, 2], [1, 3, 3], [1, -1], [1, 0.5]):
        try:
            recover_denominations(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | arrays no coin set can produce raise ValueError | Accepted: {errors}")

    import random
    test_number += 1
    rng = random.Random(129)
    bad = []
    for _ in range(500):
        n = rng.randint(1, 30)
        coins = sorted(rng.sample(range(1, n), rng.randint(0, min(5, n - 1)))) if n > 1 else []
        ways = ways_from_coins(coins, n)
        # only coins that fit below n leave a trace in the first n entries; all of them do here
        if recover_denominations(ways) != coins:
            bad.append((coins, n))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random coin sets: generate the ways array, recover the coins exactly | Bad: {bad[:2]}")

    test_number += 1
    bad, valid_count, invalid_count = [], 0, 0
    for _ in range(1500):
        n = rng.randint(1, 8)
        ways = [1] + [rng.randint(0, 3) for _ in range(n - 1)]
        oracle = denominations_by_subsets(ways)
        try:
            result = recover_denominations(ways)
        except ValueError:
            result = None
        valid_count += result is not None
        invalid_count += result is None
        if (oracle == [] and result is not None) or (oracle and result != oracle[0]) or len(oracle) > 1:
            bad.append(ways)
    ok = not bad and valid_count > 100 and invalid_count > 100
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 1500 seeded random small arrays: accepted exactly when some coin set produces them, with the same answer as trying every subset ({valid_count} valid, {invalid_count} not) | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
