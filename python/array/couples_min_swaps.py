"""
This problem was asked by Spotify.

There are N couples sitting in a row of length 2 * N. They are currently
ordered randomly, but would like to rearrange themselves so that each
couple's partners can sit side by side.

What is the minimum number of swaps necessary for this to happen?
"""

from collections import deque


def min_swaps_for_couples(row):
    """
    People are numbered 0..2N-1 and couple k is (2k, 2k + 1), so a
    person's partner is `person ^ 1`. Sweep the seat pairs from the left:
    if the person next to row[i] is not the partner, swap the partner into
    seat i + 1. This greedy is optimal because every seat pair belongs to
    exactly one cycle of "who is waiting for whom"; a cycle of c couples
    needs c - 1 swaps whichever order they are resolved in, and fixing a
    pair can never lengthen another cycle. Equivalently the answer is N
    minus the number of such cycles.

    Seats (2i, 2i + 1) are the places a couple can occupy. The row must be
    a permutation of 0..2N-1 (ValueError otherwise). The input is not
    modified.

    Time Complexity: O(N)
    Space Complexity: O(N)
    """
    n = len(row)
    if n % 2 or sorted(row) != list(range(n)):
        raise ValueError("row must be a permutation of 0..2N-1")

    seats = list(row)
    where = {person: seat for seat, person in enumerate(seats)}
    swaps = 0
    for i in range(0, n, 2):
        partner = seats[i] ^ 1
        if seats[i + 1] != partner:
            j = where[partner]
            seats[i + 1], seats[j] = seats[j], seats[i + 1]
            where[seats[j]] = j
            where[seats[i + 1]] = i + 1
            swaps += 1
    return swaps


def min_swaps_brute_force(row):
    """Independent oracle: breadth-first search over every arrangement reachable by swapping any two seats."""
    def solved(state):
        return all(state[i] ^ 1 == state[i + 1] for i in range(0, len(state), 2))

    start = tuple(row)
    seen = {start}
    queue = deque([(start, 0)])
    while queue:
        state, steps = queue.popleft()
        if solved(state):
            return steps
        for i in range(len(state)):
            for j in range(i + 1, len(state)):
                swapped = list(state)
                swapped[i], swapped[j] = swapped[j], swapped[i]
                swapped = tuple(swapped)
                if swapped not in seen:
                    seen.add(swapped)
                    queue.append((swapped, steps + 1))


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([0, 2, 1, 3], 1),
        ([3, 2, 0, 1], 0),                 # both couples already adjacent
        ([], 0),
        ([1, 0], 0),
        ([0, 2, 4, 6, 7, 1, 3, 5], 3),     # a single cycle through all four couples: 4 - 1 swaps
        ([5, 4, 2, 6, 3, 1, 0, 7], 2),
        ([0, 4, 2, 6, 1, 5, 3, 7], 2),
        ([1, 3, 0, 2], 1),
    ]

    test_number = 0
    for row, expected in test_cases:
        test_number += 1
        snapshot = list(row)
        result = min_swaps_for_couples(row)
        print(f"Test {test_number}: {'PASS' if result == expected and row == snapshot else 'FAIL'} | row={row} | Expected: {expected}, Got: {result}")

    import itertools
    test_number += 1
    bad = []
    for people in (2, 4, 6):
        for arrangement in itertools.permutations(range(people)):
            if min_swaps_for_couples(list(arrangement)) != min_swaps_brute_force(arrangement):
                bad.append(arrangement)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every arrangement of 1, 2 and 3 couples equals the breadth-first minimum | Bad: {bad[:2]}")

    import random
    test_number += 1
    rng = random.Random(58)
    bad = []
    for _ in range(60):
        arrangement = list(range(8))
        rng.shuffle(arrangement)
        if min_swaps_for_couples(arrangement) != min_swaps_brute_force(arrangement):
            bad.append(arrangement)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 60 random arrangements of 4 couples match the breadth-first minimum | Bad: {bad[:2]}")

    for bad_row in ([0, 1, 2], [0, 0, 1, 1]):
        test_number += 1
        try:
            min_swaps_for_couples(bad_row)
            print(f"Test {test_number}: FAIL | {bad_row} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | {bad_row} raises ValueError")


if __name__ == "__main__":
    run_tests()
