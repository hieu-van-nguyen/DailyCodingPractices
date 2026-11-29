"""
This problem was asked by Airbnb.

You are given an array X of floating-point numbers x1, x2, ... xn. These can
be rounded up or down to create a corresponding array Y of integers y1, y2,
... yn.

Write an algorithm that finds an appropriate Y array with the following
properties:

The rounded sums of both arrays should be equal.
The absolute pairwise difference between elements is minimized. In other
words, |x1- y1| + |x2- y2| + ... + |xn- yn| should be as small as possible.
For example, suppose your input is [1.3, 2.3, 4.4]. In this case you cannot
do better than [1, 2, 5], which has an absolute difference of |1.3 - 1| +
|2.3 - 2| + |4.4 - 5| = 1
"""

import math
from fractions import Fraction


def round_preserving_sum(values):
    """
    Each x is rounded either down to floor(x) or up to ceil(x). The target
    is sum(Y) = round(sum(X)), halves rounding up (the usual rounding;
    Python's round() would send halves to the even neighbour).
      1. Start with every element rounded DOWN: sum(floors) is at most the
         target.
      2. The shortfall d = target - sum(floors) says how many elements must
         go UP instead (d is at most the number of non-integers, because
         the fractional parts add to less than that count).
      3. Rounding x up instead of down changes the error from frac to
         1 - frac, a change of (1 - 2 * frac), which is smallest for the
         LARGEST fractional parts. So round up the d elements with the
         biggest fractional parts. Exchanging any chosen element for an
         unchosen one with a smaller fraction never lowers the total
         error, so this is optimal.
    All arithmetic is done with exact Fractions of the given numbers, so
    there are no rounding surprises from binary floating point. Ties
    between equal fractions are broken by position (earlier first).

    Returns the list Y of ints. The input must be finite numbers.

    Note: the prompt's example [1.3, 2.3, 4.4] gives [1, 2, 5] with total error
    0.3 + 0.3 + 0.6 = 1.2 (the prompt says 1). Nothing does better.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    exact = [Fraction(v) for v in values]
    floors = [math.floor(x) for x in exact]
    target = math.floor(sum(exact) + Fraction(1, 2))
    extra = target - sum(floors)
    order = sorted(range(len(exact)), key=lambda i: (-(exact[i] - floors[i]), i))
    result = floors[:]
    for i in order[:extra]:
        if exact[i] != floors[i]:
            result[i] += 1
    return result


def total_error(values, rounded):
    return sum(abs(Fraction(x) - y) for x, y in zip(values, rounded))


def best_by_brute_force(values):
    """
    Independent oracle: try every floor/ceil choice for every element, keep
    the choices whose sum equals the rounded sum, and return the smallest
    total error.
    """
    from itertools import product
    exact = [Fraction(v) for v in values]
    target = math.floor(sum(exact) + Fraction(1, 2))
    options = [(math.floor(x), math.ceil(x)) for x in exact]
    return min(total_error(values, choice) for choice in product(*options) if sum(choice) == target)


# --- Test Suite ---

def run_tests():
    values = [1.3, 2.3, 4.4]
    result = round_preserving_sum(values)
    error = float(total_error(values, result))
    print(f"Test 1: {'PASS' if result == [1, 2, 5] and abs(error - 1.2) < 1e-9 else 'FAIL'} | prompt example: [1, 2, 5], total error 1.2 (the prompt says 1) | Got: {result}, error {error:.4f}")

    test_cases = [
        ([], []),
        ([2.0, 3.0], [2, 3]),
        ([0.5, 0.5], [1, 0]),                 # sum 1: one of the two halves goes up (earlier first)
        ([1.4, 1.4], [2, 1]),                 # sum 2.8 rounds to 3, so one element goes up
        ([-1.5, -1.5], [-1, -2]),
        ([0.2, 0.2, 0.2], [1, 0, 0]),
        ([0.6, 0.6, 0.6], [1, 1, 0]),
        ([2.5], [3]),
    ]
    test_number = 1
    for values, expected in test_cases:
        test_number += 1
        result = round_preserving_sum(values)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {values} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(159)
    bad, nontrivial = [], 0
    for _ in range(1500):
        values = [Fraction(rng.randint(-60, 60), rng.choice((1, 2, 3, 4, 10))) for _ in range(rng.randint(0, 8))]
        result = round_preserving_sum(values)
        target = math.floor(sum(values) + Fraction(1, 2))
        nontrivial += result != [math.floor(v) for v in values]
        if sum(result) != target or total_error(values, result) != (best_by_brute_force(values) if values else 0) \
                or any(y not in (math.floor(x), math.ceil(x)) for x, y in zip(values, result)):
            bad.append(values)
    ok = not bad and nontrivial > 300
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 1500 seeded random arrays (exact fractions): the sum matches the rounded sum, every element goes to its floor or ceiling, and the total error equals the exhaustive minimum ({nontrivial} needed round-ups) | Bad: {bad[:1]}")

    test_number += 1
    big = [0.37 * i % 1 + i % 7 for i in range(50_000)]
    rounded = round_preserving_sum(big)
    exact_sum = sum(Fraction(v) for v in big)
    print(f"Test {test_number}: {'PASS' if sum(rounded) == math.floor(exact_sum + Fraction(1, 2)) else 'FAIL'} | 50000 floats: the rounded sum is preserved")


if __name__ == "__main__":
    run_tests()
