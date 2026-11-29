"""
This problem was asked by Atlassian.

MegaCorp wants to give bonuses to its employees based on how many lines of
codes they have written. They would like to give the smallest positive
amount to each worker consistent with the constraint that if a developer
has written more lines of code than their neighbor, they should receive
more money.

Given an array representing a line of seats of employees at MegaCorp,
determine how much each one should get paid.

For example, given [10, 40, 200, 1000, 60, 30], you should return
[1, 2, 3, 4, 2, 1].
"""


def bonuses(lines_of_code):
    """
    Two sweeps, one for each neighbour. Start everyone at 1 (the smallest
    positive amount). Left to right: whoever wrote more than the person on
    their left gets one more than that person. Right to left: whoever wrote
    more than the person on their right must also get more than that
    person, so take the larger of the current amount and one more than the
    right neighbour's. Each sweep only raises amounts, and only when a
    constraint demands it, so the result is the pointwise minimum
    satisfying everything. Equal neighbours impose no constraint.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    n = len(lines_of_code)
    pay = [1] * n
    for i in range(1, n):
        if lines_of_code[i] > lines_of_code[i - 1]:
            pay[i] = pay[i - 1] + 1
    for i in range(n - 2, -1, -1):
        if lines_of_code[i] > lines_of_code[i + 1]:
            pay[i] = max(pay[i], pay[i + 1] + 1)
    return pay


def bonuses_by_relaxation(lines_of_code):
    """Independent oracle: start at 1 and keep fixing violated neighbour constraints until none remain."""
    n = len(lines_of_code)
    pay = [1] * n
    changed = True
    while changed:
        changed = False
        for i in range(n):
            for j in (i - 1, i + 1):
                if 0 <= j < n and lines_of_code[i] > lines_of_code[j] and pay[i] <= pay[j]:
                    pay[i] = pay[j] + 1
                    changed = True
    return pay


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([10, 40, 200, 1000, 60, 30], [1, 2, 3, 4, 2, 1]),
        ([], []),
        ([5], [1]),
        ([1, 2, 3, 4], [1, 2, 3, 4]),
        ([4, 3, 2, 1], [4, 3, 2, 1]),
        ([5, 5, 5], [1, 1, 1]),                 # equal neighbours: no constraint
        ([1, 3, 2, 2, 1], [1, 2, 1, 2, 1]),
        ([1, 2, 2], [1, 2, 1]),
        ([3, 1, 2, 1, 3], [2, 1, 2, 1, 2]),
        ([1, 3, 4, 5, 2], [1, 2, 3, 4, 1]),
    ]

    test_number = 0
    for lines, expected in test_cases:
        test_number += 1
        result = bonuses(lines)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | lines={lines} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(93)
    bad = []
    for _ in range(500):
        lines = [rng.randint(0, 6) for _ in range(rng.randint(0, 12))]
        result = bonuses(lines)
        valid = all(p >= 1 for p in result) and all(
            (result[i] > result[i + 1]) if lines[i] > lines[i + 1] else (result[i] < result[i + 1]) if lines[i] < lines[i + 1] else True
            for i in range(len(lines) - 1))
        if result != bonuses_by_relaxation(lines) or not valid:
            bad.append(lines)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random lines: every constraint holds and the amounts equal the relaxation oracle's minimum | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
