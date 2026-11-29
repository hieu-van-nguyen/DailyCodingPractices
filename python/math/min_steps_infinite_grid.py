"""
This problem was asked by Google.

You are in an infinite 2D grid where you can move in any of the 8
directions:

(x,y) to
   (x+1, y),
   (x - 1, y),
   (x, y+1),
   (x, y-1),
   (x-1, y-1),
   (x+1,y+1),
   (x-1,y+1),
   (x+1,y-1)

You are given a sequence of points and the order in which you need to
cover the points. Give the minimum number of steps in which you can
achieve it. You start from the first point.

Example:

Input: [(0, 0), (1, 1), (1, 2)]
Output: 2

It takes 1 step to move from (0, 0) to (1, 1). It takes one more step to
move from (1, 1) to (1, 2).
"""


def min_steps(points):
    """
    With diagonal moves allowed, the fewest steps between two points is
    their Chebyshev distance, max(|dx|, |dy|): move diagonally to cancel
    the smaller offset while also closing part of the larger one, then
    go straight for the remainder. Since the visiting order is fixed and
    the grid is infinite (no obstacles), the answer is the sum of that
    distance over each consecutive pair. Fewer than two points need no
    steps.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    total = 0
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        total += max(abs(x2 - x1), abs(y2 - y1))
    return total


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([(0, 0), (1, 1), (1, 2)], 2),
        ([], 0),
        ([(3, 4)], 0),
        ([(0, 0), (0, 0)], 0),            # repeated point costs nothing
        ([(0, 0), (3, 3)], 3),            # pure diagonal
        ([(0, 0), (5, 2)], 5),            # diagonal then straight
        ([(0, 0), (-4, 7)], 7),           # negative coordinates
        ([(0, 0), (2, 1), (-1, -3), (0, 0)], 2 + 4 + 3),  # revisiting the start
    ]

    for i, (points, expected) in enumerate(test_cases, 1):
        result = min_steps(points)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | points={points} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
