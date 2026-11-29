"""
This problem was asked by Google.

You are given an array of arrays of integers, where each array
corresponds to a row in a triangle of numbers. For example,
[[1], [2, 3], [1, 5, 1]] represents the triangle:

  1
 2 3
1 5 1

We define a path in the triangle to start at the top and go down one row
at a time to an adjacent value, eventually ending with an entry on the
bottom row. For example, 1 -> 3 -> 5. The weight of the path is the sum
of the entries.

Write a program that returns the weight of the maximum weight path
"""


def max_path_weight(triangle):
    """
    Bottom-up DP. From entry j of a row you may step to entry j or j + 1
    of the row below, so the best weight starting at (row, j) is its value
    plus the larger of the two best weights below. Fold the triangle
    upward one row at a time, keeping only one row of running bests; the
    single value left at the top is the answer. Negative entries are fine.
    The input is not modified, and an empty triangle weighs 0.

    Time Complexity: O(n) for n total entries
    Space Complexity: O(r) for r rows
    """
    if not triangle:
        return 0

    best = list(triangle[-1])
    for row in reversed(triangle[:-1]):
        best = [value + max(best[j], best[j + 1]) for j, value in enumerate(row)]
    return best[0]


def max_path_weight_brute_force(triangle):
    """Independent oracle: enumerate every top-to-bottom path."""
    if not triangle:
        return 0

    def walk(row, col):
        value = triangle[row][col]
        if row == len(triangle) - 1:
            return value
        return value + max(walk(row + 1, col), walk(row + 1, col + 1))

    return walk(0, 0)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([[1], [2, 3], [1, 5, 1]], 9),                    # 1 -> 3 -> 5
        ([], 0),
        ([[7]], 7),
        ([[-1], [-2, -3]], -3),                            # all negative: least bad path
        ([[3], [7, 4], [2, 4, 6], [8, 5, 9, 3]], 23),      # 3 + 7 + 4 + 9
        ([[1], [1, 1], [1, 1, 1]], 3),
        ([[5], [-10, 1], [-10, -10, 2]], 8),               # 5 + 1 + 2, greedy right works here
        ([[1], [10, 2], [1, 1, 100]], 103),                # greedy would take 10; the right branch wins via 100
    ]

    test_number = 0
    for triangle, expected in test_cases:
        test_number += 1
        snapshot = [list(row) for row in triangle]
        result = max_path_weight(triangle)
        ok = result == expected and triangle == snapshot
        print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | {triangle} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(31)
    bad = []
    for _ in range(300):
        triangle = [[rng.randint(-9, 9) for _ in range(r + 1)] for r in range(rng.randint(0, 7))]
        if max_path_weight(triangle) != max_path_weight_brute_force(triangle):
            bad.append(triangle)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 300 seeded random triangles match the path-enumeration oracle | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
