"""
This problem was asked by Facebook.

Given a stream of elements too large to store in memory, pick a random
element from the stream with uniform probability.
"""

import random


def reservoir_sample(stream, rng=None):
    """
    Reservoir sampling (k=1): keep the first element as the current pick,
    then for each subsequent i-th element (1-indexed), replace the pick
    with probability 1/i. This consumes the stream in a single pass and
    never holds more than one element at a time.

    Time Complexity: O(n), one pass over the stream
    Space Complexity: O(1)
    """
    rng = rng or random
    chosen = None

    for i, item in enumerate(stream, start=1):
        if rng.randint(1, i) == 1:
            chosen = item

    return chosen


# --- Test Suite ---

def run_tests():
    rng = random.Random(7)

    # Test 1: single-element stream always returns that element.
    result = reservoir_sample(iter([42]), rng=rng)
    print(f"Test 1: {'PASS' if result == 42 else 'FAIL'} | Expected: 42, Got: {result}")

    # Test 2: empty stream returns None.
    result = reservoir_sample(iter([]), rng=rng)
    print(f"Test 2: {'PASS' if result is None else 'FAIL'} | Expected: None, Got: {result}")

    # Test 3: uniformity check over many trials. Each of the 5 elements
    # should be picked roughly 1/5 of the time; allow generous slack since
    # this is a randomized statistical test, not an exact one.
    population = [0, 1, 2, 3, 4]
    trials = 20_000
    counts = [0] * len(population)

    for _ in range(trials):
        picked = reservoir_sample(iter(population), rng=rng)
        counts[picked] += 1

    expected_share = trials / len(population)
    within_tolerance = all(
        abs(count - expected_share) / expected_share < 0.15 for count in counts
    )
    print(
        f"Test 3: {'PASS' if within_tolerance else 'FAIL'} "
        f"| Counts: {counts} | Expected each near: {expected_share:.0f}"
    )

    # Test 4: works with a true one-pass generator (not just a list/iter).
    def gen():
        for x in range(1000):
            yield x

    result = reservoir_sample(gen(), rng=rng)
    in_range = result is not None and 0 <= result < 1000
    print(f"Test 4: {'PASS' if in_range else 'FAIL'} | Got: {result} (expected in [0, 1000))")


if __name__ == "__main__":
    run_tests()
