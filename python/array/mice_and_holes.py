"""
This problem was asked by Amazon.

Consider the following scenario: there are N mice and N holes placed at
integer points along a line. Given this, find a method that maps mice to
holes such that the largest number of steps any mouse takes is minimized.

Each move consists of moving one mouse one unit to the left or right, and
only one mouse can fit inside each hole.

For example, suppose the mice are positioned at [1, 4, 9, 15], and the
holes are located at [10, -5, 0, 16]. In this case, the best pairing would
require us to send the mouse at 1 to the hole at -5, so our function should
return 6
"""


def min_largest_move(mice, holes):
    """
    Sort both lists and pair them in order: the k-th mouse from the left
    goes to the k-th hole from the left. Crossing pairs never help: if mouse
    a < b were sent to holes y > x (crossed), swapping to a->x and b->y can
    only reduce the larger of the two distances (exchange argument), so
    some optimal solution has no crossings, which is exactly the sorted
    pairing. The answer is the largest distance in that pairing.

    The lists must have equal lengths (ValueError otherwise). With no mice
    the answer is 0. Positions may be any numbers.

    Time Complexity: O(N log N)
    Space Complexity: O(N) for the sorted copies
    """
    return max((abs(m - h) for m, h in zip(*_sorted_pairs(mice, holes))), default=0)


def _sorted_pairs(mice, holes):
    if len(mice) != len(holes):
        raise ValueError("there must be as many holes as mice")
    return sorted(mice), sorted(holes)


def assign_holes(mice, holes):
    """The optimal pairing itself: a list of (mouse position, hole position) pairs, ordered left to right."""
    ordered_mice, ordered_holes = _sorted_pairs(mice, holes)
    return list(zip(ordered_mice, ordered_holes))


def min_largest_move_by_permutations(mice, holes):
    """Independent oracle: try every one-to-one assignment of mice to holes."""
    from itertools import permutations
    if len(mice) != len(holes):
        raise ValueError("there must be as many holes as mice")
    if not mice:
        return 0
    return min(max(abs(m - h) for m, h in zip(mice, order)) for order in permutations(holes))


# --- Test Suite ---

def run_tests():
    result = min_largest_move([1, 4, 9, 15], [10, -5, 0, 16])
    print(f"Test 1: {'PASS' if result == 6 else 'FAIL'} | prompt example: the mouse at 1 goes to the hole at -5 | Expected: 6, Got: {result}")

    pairs = assign_holes([1, 4, 9, 15], [10, -5, 0, 16])
    print(f"Test 2: {'PASS' if pairs == [(1, -5), (4, 0), (9, 10), (15, 16)] else 'FAIL'} | the pairing is sorted against sorted | Got: {pairs}")

    test_cases = [
        (([], []), 0),
        (([5], [5]), 0),
        (([5], [-3]), 8),
        (([1, 2], [2, 1]), 0),
        (([0, 10], [4, 6]), 4),
        (([-3, -1, 7], [8, -2, 0]), 1),
        (([3, 3, 3], [1, 5, 3]), 2),
    ]
    test_number = 2
    for (mice, holes), expected in test_cases:
        test_number += 1
        result = min_largest_move(mice, holes)
        oracle = min_largest_move_by_permutations(mice, holes)
        print(f"Test {test_number}: {'PASS' if result == expected == oracle else 'FAIL'} | mice={mice}, holes={holes} | Expected: {expected}, Got: {result}, all assignments: {oracle}")

    test_number += 1
    try:
        min_largest_move([1, 2], [1])
        print(f"Test {test_number}: FAIL | different counts | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | different numbers of mice and holes raise ValueError")

    test_number += 1
    mice, holes = [9, 1, 15, 4], [10, -5, 0, 16]
    min_largest_move(mice, holes)
    print(f"Test {test_number}: {'PASS' if mice == [9, 1, 15, 4] and holes == [10, -5, 0, 16] else 'FAIL'} | the inputs are not reordered")

    import random
    test_number += 1
    rng = random.Random(135)
    bad = []
    for _ in range(1500):
        n = rng.randint(0, 7)
        mice = [rng.randint(-20, 20) for _ in range(n)]
        holes = [rng.randint(-20, 20) for _ in range(n)]
        if min_largest_move(mice, holes) != min_largest_move_by_permutations(mice, holes):
            bad.append((mice, holes))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random layouts of up to 7 mice match trying every assignment | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
