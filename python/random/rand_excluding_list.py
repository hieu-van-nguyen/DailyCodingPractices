"""
This problem was asked by Google.

Given an integer n and a list of integers l, write a function that
randomly generates a number from 0 to n-1 that isn't in l (uniform).
"""

import random


def rand_excluding(n, excluded, rand_fn=None):
    """
    Rejection sampling: draw uniformly from [0, n - 1] and retry whenever
    the draw lands in the excluded set. Every allowed value has equal
    probability of being accepted on each try, so the conditional
    distribution over accepted draws is exactly uniform over the
    allowed values.

    Requires at least one value in [0, n - 1] to not be excluded, or the
    retry loop would never terminate.

    Time Complexity: O(1) expected (amortized over the n / (n - |excluded|)
    expected tries), after an O(|excluded|) set conversion
    Space Complexity: O(|excluded|)
    """
    excluded_set = set(excluded)
    if len(excluded_set) >= n:
        raise ValueError("every value in [0, n - 1] is excluded; no valid draw exists")

    draw = rand_fn if rand_fn is not None else (lambda: random.randint(0, n - 1))

    while True:
        candidate = draw()
        if candidate not in excluded_set:
            return candidate


# --- Test Suite ---

def run_tests():
    # Deterministic trace: the fixture must START with an excluded value
    # so the rejection/retry branch is actually exercised.
    fixed_sequence = iter([2, 4, 1])
    fake_draw = lambda: next(fixed_sequence)
    result1 = rand_excluding(5, [2, 4], rand_fn=fake_draw)
    print(f"Test 1: {'PASS' if result1 == 1 else 'FAIL'} | Rejects 2, 4, then accepts 1 | Expected: 1, Got: {result1}")

    # No rejection needed.
    fixed_sequence2 = iter([3])
    fake_draw2 = lambda: next(fixed_sequence2)
    result2 = rand_excluding(5, [0, 1], rand_fn=fake_draw2)
    print(f"Test 2: {'PASS' if result2 == 3 else 'FAIL'} | No rejection needed | Expected: 3, Got: {result2}")

    # Live-random path: only assert hard invariants -- range, never in
    # the excluded list, and every allowed value eventually appears.
    excluded = [1, 3]
    results = [rand_excluding(5, excluded) for _ in range(2000)]
    in_range = all(0 <= v < 5 for v in results)
    never_excluded = all(v not in excluded for v in results)
    allowed_values = {0, 2, 4}
    all_allowed_seen = set(results) == allowed_values
    print(f"Test 3: {'PASS' if in_range else 'FAIL'} | All results within [0, n-1]")
    print(f"Test 4: {'PASS' if never_excluded else 'FAIL'} | No result is ever in the excluded list")
    print(f"Test 5: {'PASS' if all_allowed_seen else 'FAIL'} | All allowed values appeared at least once")

    # Every value excluded -> no valid draw exists, should raise.
    try:
        rand_excluding(3, [0, 1, 2])
        print("Test 6: FAIL | All values excluded | Expected: ValueError, Got: no exception")
    except ValueError:
        print("Test 6: PASS | All values excluded raises ValueError")


if __name__ == "__main__":
    run_tests()
