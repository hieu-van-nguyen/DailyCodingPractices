"""
This problem was asked by Square.

You are given a histogram consisting of rectangles of different heights.
These heights are represented in an input list, such that [1, 3, 2, 5]
corresponds to the following diagram:

      x
      x
  x   x
  x x x
x x x x

Determine the area of the largest rectangle that can be formed only from
the bars of the histogram. For the diagram above, for example, this would
be six, representing the 2 x 3 area at the bottom right
"""


def largest_rectangle(heights):
    """
    Monotonic stack. A rectangle's height is limited by its shortest bar,
    so for each bar consider the widest rectangle in which that bar is the
    shortest: it stretches left and right until it meets a lower bar. Keep
    a stack of (start position, height) with heights increasing. When a
    bar lower than the top arrives, the top's rectangle cannot extend any
    further right: pop it, compute height x (current position - its start),
    and let the new bar inherit the popped start (the new bar can extend
    left as far as the popped bar did). A sentinel height of 0 at the end
    flushes the stack. Each bar is pushed and popped once.

    Heights must be non-negative numbers. An empty histogram has area 0.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if any(h < 0 for h in heights):
        raise ValueError("heights must not be negative")
    best = 0
    stack = []                                   # (leftmost index the bar extends to, height), heights increasing
    for position, height in enumerate(list(heights) + [0]):
        start = position
        while stack and stack[-1][1] >= height:
            start, top = stack.pop()
            best = max(best, top * (position - start))
        stack.append((start, height))
    return best


def largest_rectangle_by_brute_force(heights):
    """Independent oracle: every choice of left and right bar, with the height of the lowest bar in between."""
    best = 0
    for left in range(len(heights)):
        lowest = heights[left]
        for right in range(left, len(heights)):
            lowest = min(lowest, heights[right])
            best = max(best, lowest * (right - left + 1))
    return best


# --- Test Suite ---

def run_tests():
    result = largest_rectangle([1, 3, 2, 5])
    print(f"Test 1: {'PASS' if result == 6 else 'FAIL'} | prompt example: the 2 x 3 block at the bottom right | Expected: 6, Got: {result}")

    test_cases = [
        ([], 0), ([0], 0), ([5], 5), ([2, 2, 2], 6), ([1, 2, 3, 4, 5], 9), ([5, 4, 3, 2, 1], 9),
        ([2, 1, 5, 6, 2, 3], 10), ([6, 2, 5, 4, 5, 1, 6], 12), ([0, 0, 0], 0), ([3, 0, 3], 3),
        ([2.5, 2.5], 5.0), ([1, 1, 1, 1, 10], 10),
    ]
    test_number = 1
    for heights, expected in test_cases:
        test_number += 1
        result = largest_rectangle(heights)
        print(f"Test {test_number}: {'PASS' if result == expected == largest_rectangle_by_brute_force(heights) else 'FAIL'} | heights={heights} | Expected: {expected}, Got: {result}")

    test_number += 1
    try:
        largest_rectangle([1, -2])
        print(f"Test {test_number}: FAIL | negative height | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative heights raise ValueError")

    import random
    test_number += 1
    rng = random.Random(158)
    bad = []
    for _ in range(2000):
        heights = [rng.randint(0, 9) for _ in range(rng.randint(0, 14))]
        if largest_rectangle(heights) != largest_rectangle_by_brute_force(heights):
            bad.append(heights)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 2000 seeded random histograms match the O(n^2) brute force | Bad: {bad[:2]}")

    test_number += 1
    n = 200_000
    print(f"Test {test_number}: {'PASS' if largest_rectangle(list(range(1, n + 1))) == (n // 2) * (n // 2 + 1) and largest_rectangle([7] * n) == 7 * n else 'FAIL'} | {n} bars in linear time (a staircase and a flat wall)")

    test_number += 1
    original = [1, 3, 2, 5]
    largest_rectangle(original)
    print(f"Test {test_number}: {'PASS' if original == [1, 3, 2, 5] else 'FAIL'} | the input list is not modified")


if __name__ == "__main__":
    run_tests()
