"""
This problem was asked by Walmart Labs.

There are M people sitting in a row of N seats, where M < N. Your task is
to redistribute people such that there are no gaps between any of them,
while keeping overall movement to a minimum.

For example, suppose you are faced with an input of [0, 1, 1, 0, 1, 0, 0, 0,
1], where 0 represents an empty seat and 1 represents a person. In this
case, one solution would be to place the person on the right in the fourth
seat. We can consider the cost of a solution to be the sum of the absolute
distance each person must move, so that the cost here would be five.

Given an input such as the one above, return the lowest possible cost of
moving people to remove all gaps.
"""


def min_move_cost(seats):
    """
    The people end up in one block of M adjacent seats starting at some
    seat s. Moving people past each other never helps (swapping two people
    who cross can only shorten the total distance), so the i-th person from
    the left (at seat p_i) goes to seat s + i, costing |p_i - (s + i)| =
    |(p_i - i) - s|. Let q_i = p_i - i. The total cost is sum |q_i - s|,
    which is smallest when s is the MEDIAN of the q_i (the classic
    "meeting point" result). The median of the q_i always lies between the
    smallest and largest q, which keeps the block inside the row.

    `seats` holds 0s and 1s. With nobody seated the cost is 0.

    Time Complexity: O(N)
    Space Complexity: O(M)
    """
    if any(seat not in (0, 1) for seat in seats):
        raise ValueError("seats must be 0 or 1")
    shifted = [position - index for index, position in enumerate(i for i, seat in enumerate(seats) if seat)]
    if not shifted:
        return 0
    median = shifted[len(shifted) // 2]                    # the q_i are already sorted
    return sum(abs(q - median) for q in shifted)


def compacted_arrangement(seats):
    """One optimal result: the row with everybody moved into a gap-free block at the best starting seat."""
    if any(seat not in (0, 1) for seat in seats):
        raise ValueError("seats must be 0 or 1")
    shifted = [position - index for index, position in enumerate(i for i, seat in enumerate(seats) if seat)]
    if not shifted:
        return list(seats)
    start = shifted[len(shifted) // 2]
    arrangement = [0] * len(seats)
    for index in range(len(shifted)):
        arrangement[start + index] = 1
    return arrangement


def min_move_cost_by_assignment(seats):
    """
    Independent oracle for small rows: try EVERY block position and EVERY
    way of sending the people to the block's seats (all permutations, so no
    assumption about people not crossing), and take the cheapest.
    """
    from itertools import permutations
    people = [i for i, seat in enumerate(seats) if seat]
    m, n = len(people), len(seats)
    if m == 0:
        return 0
    best = None
    for start in range(n - m + 1):
        slots = list(range(start, start + m))
        for order in permutations(slots):
            cost = sum(abs(person - slot) for person, slot in zip(people, order))
            best = cost if best is None else min(best, cost)
    return best


# --- Test Suite ---

def run_tests():
    seats = [0, 1, 1, 0, 1, 0, 0, 0, 1]
    result = min_move_cost(seats)
    print(f"Test 1: {'PASS' if result == 5 else 'FAIL'} | prompt example | Expected: 5, Got: {result}")

    arrangement = compacted_arrangement(seats)
    positions = [i for i, seat in enumerate(arrangement) if seat]
    contiguous = positions == list(range(positions[0], positions[0] + len(positions)))
    moved = sum(abs(a - b) for a, b in zip([i for i, s in enumerate(seats) if s], positions))
    print(f"Test 2: {'PASS' if contiguous and len(positions) == 4 and moved == 5 else 'FAIL'} | the arrangement returned is gap-free, has everyone, and costs 5 | Got: {arrangement}")

    test_cases = [
        ([], 0),
        ([0, 0, 0], 0),
        ([1, 0, 0], 0),
        ([1, 1, 1, 0], 0),                  # already together
        ([0, 1, 1, 0], 0),
        ([1, 0, 1], 1),
        ([1, 0, 0, 1], 2),
        ([1, 0, 0, 0, 0, 1], 4),
        ([1, 0, 1, 0, 1, 0, 1], 4),
        ([1, 0, 0, 1, 0, 0, 1], 4),
    ]
    test_number = 2
    for row, expected in test_cases:
        test_number += 1
        result = min_move_cost(row)
        oracle = min_move_cost_by_assignment(row)
        print(f"Test {test_number}: {'PASS' if result == expected == oracle else 'FAIL'} | seats={row} | Expected: {expected}, Got: {result}, exhaustive: {oracle}")

    import random
    test_number += 1
    rng = random.Random(124)
    bad = []
    for _ in range(800):
        row = [rng.randint(0, 1) for _ in range(rng.randint(0, 9))]
        result = min_move_cost(row)
        arrangement = compacted_arrangement(row)
        people = [i for i, s in enumerate(row) if s]
        spots = [i for i, s in enumerate(arrangement) if s]
        gap_free = not spots or spots == list(range(spots[0], spots[-1] + 1))
        if result != min_move_cost_by_assignment(row) or len(spots) != len(people) or not gap_free or sum(abs(a - b) for a, b in zip(people, spots)) != result:
            bad.append(row)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 800 seeded random rows match trying every block and every assignment, and the arrangement achieves that cost | Bad: {bad[:2]}")

    test_number += 1
    try:
        min_move_cost([1, 2, 0])
        print(f"Test {test_number}: FAIL | seat value 2 | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | values other than 0 and 1 raise ValueError")

    test_number += 1
    big = [1, 0] * 50_000
    expected_big = sum(abs(q - 25_000) for q in range(50_000))          # the q_i are 0, 1, 2, ..., 49999 here
    print(f"Test {test_number}: {'PASS' if min_move_cost(big) == expected_big else 'FAIL'} | 100000 seats are handled in linear time (cost {min_move_cost(big)})")

if __name__ == "__main__":
    run_tests()
