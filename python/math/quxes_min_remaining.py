"""
This problem was asked by Facebook.

On a mysterious island there are creatures known as Quxes which come in
three colors: red, green, and blue. One power of the Qux is that if two of
them are standing next to each other, they can transform into a single
creature of the third color.

Given N Quxes standing in a line, determine the smallest number of them
remaining after any possible sequence of such transformations.

For example, given the input ['R', 'G', 'B', 'G', 'B'], it is possible to
end up with a single Qux through the following steps:

        Arrangement       |   Change
----------------------------------------
['R', 'G', 'B', 'G', 'B'] | (R, G) -> B
['B', 'B', 'G', 'B']      | (B, G) -> R
['B', 'R', 'B']           | (R, B) -> G
['B', 'G']                | (B, G) -> R
['R']                     |
"""

from collections import Counter
from functools import lru_cache


def min_quxes_remaining(quxes):
    """
    Closed form, from one invariant. A transformation changes the three
    colour counts (R, G, B) by (-1, -1, +1) in some order, so every count
    flips parity at once: the parities of the three counts always differ from
    each other in the same pattern. If all three counts have the same
    parity, that stays true after every move; one Qux left would be parities
    (1, 0, 0), which is impossible, so at least 2 must remain. Otherwise
    the line can always be reduced to a single Qux.
    Therefore, with counts r, g, b:
      - only one colour present (two counts are 0): nothing can combine,
        the answer is N;
      - otherwise, if r, g and b all have the same parity: 2;
      - otherwise: 1.
    (An empty line has 0.) Values must be 'R', 'G' or 'B'.

    The answers 1 and 2 rely on a constructive argument (a mixed line can
    always make progress); the tests confirm the whole formula against an
    exhaustive search of every line of up to 8 Quxes.

    Time Complexity: O(N)
    Space Complexity: O(1)
    """
    counts = Counter(quxes)
    if set(counts) - {"R", "G", "B"}:
        raise ValueError("quxes must be 'R', 'G' or 'B'")
    r, g, b = counts["R"], counts["G"], counts["B"]
    if [r, g, b].count(0) >= 2:
        return len(quxes)
    if r % 2 == g % 2 == b % 2:
        return 2
    return 1


def min_quxes_remaining_by_search(quxes):
    """Independent oracle: try every possible sequence of merges (memoised on the arrangement)."""
    third = {("R", "G"): "B", ("G", "R"): "B", ("R", "B"): "G", ("B", "R"): "G", ("G", "B"): "R", ("B", "G"): "R"}

    @lru_cache(maxsize=None)
    def best(line):
        smallest = len(line)
        for i in range(len(line) - 1):
            if line[i] != line[i + 1]:
                smallest = min(smallest, best(line[:i] + third[(line[i], line[i + 1])] + line[i + 2:]))
        return smallest

    return best("".join(quxes))


# --- Test Suite ---

def run_tests():
    result = min_quxes_remaining(['R', 'G', 'B', 'G', 'B'])
    print(f"Test 1: {'PASS' if result == 1 else 'FAIL'} | prompt example reduces to a single Qux | Expected: 1, Got: {result}")

    test_cases = [
        ([], 0),
        (['R'], 1),
        (['R', 'R', 'R'], 3),                 # a single colour cannot combine
        (['R', 'G'], 1),
        (['R', 'G', 'B'], 2),                 # all three counts odd
        (['R', 'R', 'G', 'G'], 2),            # all three counts even (blue is 0)
        (['R', 'R', 'G'], 1),
        (['R', 'R', 'G', 'G', 'B', 'B'], 2),
        (['R', 'G', 'G'], 1),
    ]
    test_number = 1
    for quxes, expected in test_cases:
        test_number += 1
        result = min_quxes_remaining(quxes)
        oracle = min_quxes_remaining_by_search(quxes)
        print(f"Test {test_number}: {'PASS' if result == expected == oracle else 'FAIL'} | {''.join(quxes) or '(empty)'} | Expected: {expected}, Got: {result}, search says: {oracle}")

    from itertools import product
    test_number += 1
    bad = []
    for length in range(0, 9):
        for line in product("RGB", repeat=length):
            if min_quxes_remaining(line) != min_quxes_remaining_by_search(line):
                bad.append("".join(line))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | all 9841 lines of 0-8 Quxes match exhaustive search | Bad: {bad[:3]}")

    import random
    test_number += 1
    rng = random.Random(110)
    bad = []
    for _ in range(60):
        line = [rng.choice("RGB") for _ in range(rng.randint(9, 11))]
        if min_quxes_remaining(line) != min_quxes_remaining_by_search(line):
            bad.append("".join(line))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 60 seeded random lines of 9-11 Quxes also match | Bad: {bad[:3]}")

    test_number += 1
    results = {min_quxes_remaining(line) for line in product("RGB", repeat=6)}
    print(f"Test {test_number}: {'PASS' if results == {1, 2, 6} else 'FAIL'} | on 6 Quxes the answers 1, 2 and 6 all occur | Got: {sorted(results)}")

    test_number += 1
    try:
        min_quxes_remaining(['R', 'X'])
        print(f"Test {test_number}: FAIL | colour 'X' | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | an unknown colour raises ValueError")


if __name__ == "__main__":
    run_tests()
