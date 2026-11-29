"""
This problem was asked by Two Sigma.

Using a function rand7() that returns an integer from 1 to 7 (inclusive)
with uniform probability, implement a function rand5() that returns an
integer from 1 to 5 (inclusive).
"""

import random


def rand7():
    return random.randint(1, 7)


def rand5(rand7_fn=rand7):
    """
    Rejection sampling: 1..7 doesn't divide evenly into 5 equal buckets,
    so reject any draw above 5 and retry -- the remaining 1..5 values
    are exactly uniform.

    Time Complexity: O(1) expected (rejection probability 2/7 per try)
    Space Complexity: O(1)
    """
    while True:
        num = rand7_fn()
        if num <= 5:
            return num


# --- Test Suite ---

def run_tests():
    # Deterministic trace: the sequence must START with a rejected value
    # (6 or 7) so the retry branch is actually exercised, not skipped.
    fixed_sequence = iter([7, 6, 3])
    fake_rand7 = lambda: next(fixed_sequence)
    result = rand5(fake_rand7)
    print(f"Test 1: {'PASS' if result == 3 else 'FAIL'} | Deterministic sequence (7, 6 rejected, then 3) | Expected: 3, Got: {result}")

    # A sequence with no rejections at all.
    fixed_sequence2 = iter([5])
    fake_rand7_2 = lambda: next(fixed_sequence2)
    result2 = rand5(fake_rand7_2)
    print(f"Test 2: {'PASS' if result2 == 5 else 'FAIL'} | No rejection needed | Expected: 5, Got: {result2}")

    # Live-random path: only assert hard invariants -- range and that
    # every value 1-5 is eventually seen -- never a distribution claim.
    results = [rand5() for _ in range(5000)]
    in_range = all(1 <= v <= 5 for v in results)
    all_values_seen = set(results) == set(range(1, 6))
    print(f"Test 3: {'PASS' if in_range else 'FAIL'} | All results within [1, 5]")
    print(f"Test 4: {'PASS' if all_values_seen else 'FAIL'} | All values 1-5 appeared at least once")


if __name__ == "__main__":
    run_tests()
