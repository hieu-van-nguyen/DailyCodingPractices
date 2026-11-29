"""
This problem was asked by Two Sigma.

Using a function rand5() that returns an integer from 1 to 5 (inclusive)
with uniform probability, implement a function rand7() that returns an
integer from 1 to 7 (inclusive).
"""

import random


def rand5():
    return random.randint(1, 5)


def rand7(rand5_fn=rand5):
    """
    Combine two independent rand5() calls into a uniformly random integer
    in [1, 25]: (rand5() - 1) * 5 + rand5() covers 1..25 with each value
    equally likely. Reject values above 21 (the largest multiple of 7
    that fits in the range) and resample, so the remaining 1..21 values
    map onto 1..7 with exactly uniform probability -- no bias, just an
    unbounded (but geometrically fast-terminating) number of retries.

    Time Complexity: O(1) expected (rejection probability 4/25 per try)
    Space Complexity: O(1)
    """
    while True:
        num = (rand5_fn() - 1) * 5 + rand5_fn()
        if num <= 21:
            return (num - 1) % 7 + 1


# --- Test Suite ---

def run_tests():
    trials = 10000
    results = [rand7() for _ in range(trials)]

    in_range = all(1 <= v <= 7 for v in results)
    all_values_seen = set(results) == set(range(1, 8))

    print(f"Test 1: {'PASS' if in_range else 'FAIL'} | All {trials} results within [1, 7]")
    print(f"Test 2: {'PASS' if all_values_seen else 'FAIL'} | All values 1-7 appeared at least once")

    # Deterministic check: feed a fixed cycle of rand5() outputs and
    # confirm the mapping/rejection logic behaves as designed. The first
    # pair produces a value above the rejection threshold, forcing a
    # retry; the second pair is then the one actually mapped to a result.
    fixed_sequence = iter([5, 5,   # (5-1)*5+5 = 25 -> rejected (>21), retry
                           5, 1])  # (5-1)*5+1 = 21 -> maps to (21-1)%7+1 = 7
    fake_rand5 = lambda: next(fixed_sequence)
    result = rand7(fake_rand5)
    print(f"Test 3: {'PASS' if result == 7 else 'FAIL'} | Deterministic sequence | Expected: 7, Got: {result}")


if __name__ == "__main__":
    run_tests()
