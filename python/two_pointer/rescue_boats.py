"""
This problem was asked by Glassdoor.

An imminent hurricane threatens the coastal town of Codeville. If at most
two people can fit in a rescue boat, and the maximum weight limit for a
given boat is k, determine how many boats will be needed to save everyone.

For example, given a population with weights [100, 200, 150, 80] and a boat
limit of 200, the smallest number of boats required will be three.
"""


def min_boats(weights, limit):
    """
    Greedy with two pointers on the sorted weights. The heaviest remaining
    person needs a boat anyway; the best partner to offer is the lightest
    remaining person. If even that pair is over the limit, nobody else
    fits with this person either (everyone else is heavier than the
    lightest), so the heaviest goes alone. If the pair fits, taking it
    wastes nothing: any other partner for the heaviest would be at least as
    heavy as the lightest, and pairing the lightest with someone else could
    not leave the remaining people any better off. So: boats += 1 each step,
    the heavy pointer always moves in, and the light pointer moves in too
    when the pair fits.

    Raises ValueError if a weight is negative or exceeds the limit (that
    person can never be carried), or the limit is not positive while
    people are waiting.

    Time Complexity: O(n log n) for the sort
    Space Complexity: O(n) for the sorted copy
    """
    if any(w < 0 for w in weights):
        raise ValueError("weights must not be negative")
    if weights and (limit <= 0 or max(weights) > limit):
        raise ValueError("someone is too heavy for any boat")

    ordered = sorted(weights)
    light, heavy, boats = 0, len(ordered) - 1, 0
    while light <= heavy:
        if light < heavy and ordered[light] + ordered[heavy] <= limit:
            light += 1
        heavy -= 1
        boats += 1
    return boats


def min_boats_by_subsets(weights, limit):
    """Independent oracle: bitmask DP over every group of people, for small populations."""
    n = len(weights)
    best = [0] + [n] * ((1 << n) - 1)
    for mask in range(1, 1 << n):
        first = (mask & -mask).bit_length() - 1
        rest = mask & ~(1 << first)
        best[mask] = best[rest] + 1                            # the first person rides alone
        for j in range(first + 1, n):
            if rest >> j & 1 and weights[first] + weights[j] <= limit:
                best[mask] = min(best[mask], best[rest & ~(1 << j)] + 1)
    return best[(1 << n) - 1]


# --- Test Suite ---

def run_tests():
    result = min_boats([100, 200, 150, 80], 200)
    print(f"Test 1: {'PASS' if result == 3 else 'FAIL'} | prompt example | Expected: 3, Got: {result}")

    test_cases = [
        (([], 100), 0),
        (([50], 100), 1),
        (([100, 100], 200), 1),
        (([100, 101], 200), 2),
        (([60, 60, 60], 100), 3),                  # no two fit together
        (([10, 10, 10, 10], 100), 2),              # at most TWO per boat, however light
        (([1, 2, 3, 4, 5], 5), 3),                 # (1,4), (2,3), (5)
        (([3, 5, 3, 4], 5), 4),
        (([0, 0, 0], 1), 2),
        (([5, 5, 5, 5], 10), 2),
    ]
    test_number = 1
    for (weights, limit), expected in test_cases:
        test_number += 1
        result = min_boats(weights, limit)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | weights={weights}, limit={limit} | Expected: {expected}, Got: {result}")

    test_number += 1
    errors = []
    for weights, limit in (([300], 200), ([5, -1], 10), ([5], 0)):
        try:
            min_boats(weights, limit)
            errors.append((weights, limit))
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | too-heavy, negative and zero-limit cases raise ValueError | Accepted: {errors}")

    test_number += 1
    original = [100, 200, 150, 80]
    min_boats(original, 200)
    print(f"Test {test_number}: {'PASS' if original == [100, 200, 150, 80] else 'FAIL'} | the input list is not reordered")

    import random
    test_number += 1
    rng = random.Random(111)
    bad = []
    for _ in range(1500):
        limit = rng.randint(1, 15)
        weights = [rng.randint(0, limit) for _ in range(rng.randint(0, 10))]
        if min_boats(weights, limit) != min_boats_by_subsets(weights, limit):
            bad.append((weights, limit))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random populations match the exhaustive subset DP | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
