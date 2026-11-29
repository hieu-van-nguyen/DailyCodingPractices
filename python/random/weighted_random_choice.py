"""
This problem was asked by Triplebyte.

You are given n numbers as well as n probabilities that sum up to 1.
Write a function to generate one of the numbers with its corresponding
probability.

For example, given the numbers [1, 2, 3, 4] and probabilities
[0.1, 0.5, 0.2, 0.2], your function should return 1 10% of the time, 2
50% of the time, and 3 and 4 20% of the time.

You can generate random numbers between 0 and 1 uniformly
"""

import bisect
import random


def make_weighted_chooser(numbers, probabilities, uniform=random.random):
    """
    Builds the cumulative distribution once, so each draw is a binary
    search: with probabilities [0.1, 0.5, 0.2, 0.2] the cumulative sums
    are [0.1, 0.6, 0.8, 1.0], and a uniform draw u in [0, 1) belongs to
    the first bucket whose cumulative sum is greater than u.

    Boundary rule: bisect_right means a draw landing exactly on a
    cumulative value belongs to the NEXT bucket, so each bucket is the
    half-open interval [previous_sum, sum). That matches random()'s own
    [0, 1) range and gives every bucket exactly its probability.
    The final index is clamped in case floating-point error leaves the
    last cumulative sum a hair below 1.0.

    `uniform` is injectable so tests can supply exact draws.

    Raises ValueError if the lengths differ, a probability is negative,
    or the probabilities don't sum to 1 (within 1e-9).

    Time Complexity: O(n) to build, O(log n) per draw
    Space Complexity: O(n)
    """
    if len(numbers) != len(probabilities) or not numbers:
        raise ValueError("numbers and probabilities must be non-empty and the same length")
    if any(p < 0 for p in probabilities):
        raise ValueError("probabilities must be non-negative")
    if abs(sum(probabilities) - 1.0) > 1e-9:
        raise ValueError("probabilities must sum to 1")

    cumulative = []
    running = 0.0
    for p in probabilities:
        running += p
        cumulative.append(running)

    def choose():
        index = bisect.bisect_right(cumulative, uniform())
        return numbers[min(index, len(numbers) - 1)]

    return choose


# --- Test Suite ---

def run_tests():
    numbers = [1, 2, 3, 4]
    probabilities = [0.1, 0.5, 0.2, 0.2]

    def chooser_for(draws):
        it = iter(draws)
        return make_weighted_chooser(numbers, probabilities, uniform=lambda: next(it))

    # Exact bucket edges: [0, .1)->1, [.1, .6)->2, [.6, .8)->3, [.8, 1)->4.
    draws = [0.0, 0.05, 0.0999, 0.1, 0.3, 0.5999, 0.6, 0.7, 0.8, 0.95, 0.999999]
    expected = [1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4]
    choose = chooser_for(draws)
    got = [choose() for _ in draws]
    print(f"Test 1: {'PASS' if got == expected else 'FAIL'} | bucket edges incl. exact 0.1 -> 2 | Expected: {expected}, Got: {got}")

    # Floating point: 0.1 + 0.2 + 0.7 sums to 1.0000000000000002-ish; a
    # draw just under 1 must still land in the last bucket, not overflow.
    sloppy = make_weighted_chooser(['a', 'b', 'c'], [0.1, 0.2, 0.7], uniform=lambda: 0.9999999999999999)
    print(f"Test 2: {'PASS' if sloppy() == 'c' else 'FAIL'} | draw just below 1.0 resolves to the last bucket")

    single = make_weighted_chooser(['only'], [1.0], uniform=lambda: 0.5)
    print(f"Test 3: {'PASS' if single() == 'only' else 'FAIL'} | single outcome")

    zero_weight = make_weighted_chooser(['x', 'y', 'z'], [0.5, 0.0, 0.5], uniform=iter([0.0, 0.49, 0.5, 0.99]).__next__)
    got = [zero_weight() for _ in range(4)]
    print(f"Test 4: {'PASS' if got == ['x', 'x', 'z', 'z'] else 'FAIL'} | zero-probability outcome is never chosen | Got: {got}")

    bad_inputs = (
        ("lengths differ", lambda: make_weighted_chooser([1, 2], [1.0])),
        ("does not sum to 1", lambda: make_weighted_chooser([1, 2], [0.5, 0.6])),
        ("negative probability", lambda: make_weighted_chooser([1, 2], [1.5, -0.5])),
        ("empty", lambda: make_weighted_chooser([], [])),
    )
    for name, call in bad_inputs:
        try:
            call()
            print(f"Test 5: FAIL | {name} | Expected: ValueError, Got: no exception")
        except ValueError:
            print(f"Test 5: PASS | {name} raises ValueError")

    # Live-random sanity with a seeded generator: only hard invariants
    # (every result is one of the numbers, and all four appear) -- no
    # frequency assertions, which would be flaky by nature.
    rng = random.Random(99)
    live = make_weighted_chooser(numbers, probabilities, uniform=rng.random)
    results = [live() for _ in range(2000)]
    ok = set(results) == set(numbers)
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | seeded live draws only produce the given numbers, all of them appear")


if __name__ == "__main__":
    run_tests()
