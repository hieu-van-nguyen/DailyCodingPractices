"""
This problem was asked by Square.

Assume you have access to a function toss_biased() which returns 0 or 1
with a probability that's not 50-50 (but also not 0-100 or 100-0). You
do not know the bias of the coin.

Write a function to simulate an unbiased coin toss.
"""

import random


def toss_biased():
    """A biased coin: returns 1 with probability 0.7, 0 with probability 0.3."""
    return 1 if random.random() < 0.7 else 0


def unbiased_toss(toss_biased_fn=toss_biased):
    """
    Von Neumann's trick: toss the biased coin twice. P(0,1) and P(1,0)
    are both p*(1-p) -- exactly equal regardless of the bias p -- so
    treat (0,1) as "unbiased 0" and (1,0) as "unbiased 1". A (0,0) or
    (1,1) pair is uninformative (it doesn't distinguish the coin's two
    faces), so discard it and retry.

    Time Complexity: O(1) expected (retry probability < 1 as long as the
    coin isn't deterministic)
    Space Complexity: O(1)
    """
    while True:
        first = toss_biased_fn()
        second = toss_biased_fn()
        if first == 0 and second == 1:
            return 0
        if first == 1 and second == 0:
            return 1


# --- Test Suite ---

def run_tests():
    # Deterministic trace: (1,1) is discarded (uninformative), then
    # (0,1) maps to 0. Hand-traced before writing the fixture so the
    # retry branch is actually exercised, not skipped on the first pair.
    fixed_sequence = iter([1, 1, 0, 1])
    fake_toss = lambda: next(fixed_sequence)
    result1 = unbiased_toss(fake_toss)
    print(f"Test 1: {'PASS' if result1 == 0 else 'FAIL'} | (1,1) discarded, then (0,1) -> 0 | Expected: 0, Got: {result1}")

    # Second deterministic trace: (0,0) discarded, then (1,0) -> 1.
    fixed_sequence2 = iter([0, 0, 1, 0])
    fake_toss2 = lambda: next(fixed_sequence2)
    result2 = unbiased_toss(fake_toss2)
    print(f"Test 2: {'PASS' if result2 == 1 else 'FAIL'} | (0,0) discarded, then (1,0) -> 1 | Expected: 1, Got: {result2}")

    # Live-random path with the actual biased coin: only assert the hard
    # invariants (always 0 or 1, and both outcomes do occur) -- no
    # distribution/uniformity claims.
    results = [unbiased_toss() for _ in range(2000)]
    in_range = all(v in (0, 1) for v in results)
    both_seen = set(results) == {0, 1}
    print(f"Test 3: {'PASS' if in_range else 'FAIL'} | All results are 0 or 1")
    print(f"Test 4: {'PASS' if both_seen else 'FAIL'} | Both outcomes occur over 2000 trials")


if __name__ == "__main__":
    run_tests()
